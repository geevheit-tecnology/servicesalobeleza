package handler

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"belezapura_go_api/internal/db"
)

func haversineKm(lat1, lon1, lat2, lon2 float64) float64 {
	const earthRadiusKm = 6371.0
	dLat := (lat2 - lat1) * math.Pi / 180.0
	dLon := (lon2 - lon1) * math.Pi / 180.0
	rLat1 := lat1 * math.Pi / 180.0
	rLat2 := lat2 * math.Pi / 180.0

	a := math.Sin(dLat/2)*math.Sin(dLat/2) +
		math.Cos(rLat1)*math.Cos(rLat2)*math.Sin(dLon/2)*math.Sin(dLon/2)
	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
	return math.Round(earthRadiusKm*c*10) / 10
}

// geocodeSalonAddressBestEffort resolves latitude/longitude via OpenStreetMap Nominatim (free)
// without blocking or failing the main request if unavailable.
func geocodeSalonAddressBestEffort(addr db.Address) (*float64, *float64) {
	parts := make([]string, 0, 5)
	if s := strings.TrimSpace(addr.Street); s != "" {
		if n := strings.TrimSpace(addr.Number); n != "" {
			parts = append(parts, s+" "+n)
		} else {
			parts = append(parts, s)
		}
	}
	if d := strings.TrimSpace(addr.District); d != "" {
		parts = append(parts, d)
	}
	if c := strings.TrimSpace(addr.City); c != "" {
		parts = append(parts, c)
	}
	if st := strings.TrimSpace(addr.State); st != "" {
		parts = append(parts, st)
	}
	if len(parts) == 0 && strings.TrimSpace(addr.ZipCode) != "" {
		parts = append(parts, strings.TrimSpace(addr.ZipCode))
	}
	if len(parts) == 0 {
		return nil, nil
	}
	parts = append(parts, "Brasil")
	q := strings.Join(parts, ", ")

	ctx, cancel := context.WithTimeout(context.Background(), 4*time.Second)
	defer cancel()

	endpoint := "https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + url.QueryEscape(q)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, nil
	}
	req.Header.Set("User-Agent", "LotusControl/1.0 (geevheittecnology@gmail.com)")

	client := &http.Client{Timeout: 4 * time.Second}
	resp, err := client.Do(req)
	if err != nil || resp.StatusCode >= 400 {
		if resp != nil {
			resp.Body.Close()
		}
		return nil, nil
	}
	defer resp.Body.Close()

	var rows []struct {
		Lat string `json:"lat"`
		Lon string `json:"lon"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&rows); err != nil || len(rows) == 0 {
		return nil, nil
	}
	lat, err1 := strconv.ParseFloat(rows[0].Lat, 64)
	lon, err2 := strconv.ParseFloat(rows[0].Lon, 64)
	if err1 != nil || err2 != nil {
		return nil, nil
	}
	return &lat, &lon
}

type marketplaceServicePreview struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Price    float64 `json:"price"`
	Duration int     `json:"duration"`
	Category string  `json:"category"`
}

type marketplaceSalonItem struct {
	ID            string                      `json:"id"`
	Slug          string                      `json:"slug"`
	Name          string                      `json:"name"`
	Logo          *string                     `json:"logo"`
	Cover         *string                     `json:"cover"`
	MainColor     *string                     `json:"mainColor"`
	City          string                      `json:"city"`
	District      string                      `json:"district"`
	State         string                      `json:"state"`
	AddressLine   string                      `json:"addressLine"`
	Latitude      *float64                    `json:"latitude,omitempty"`
	Longitude     *float64                    `json:"longitude,omitempty"`
	DistanceKm    *float64                    `json:"distanceKm,omitempty"`
	MinPrice      float64                     `json:"minPrice"`
	ServicesCount int                         `json:"servicesCount"`
	TopServices   []marketplaceServicePreview `json:"topServices"`
	Rating        float64                     `json:"rating"`
	ReviewsCount  int                         `json:"reviewsCount"`
}

func parseSalonReviewsSummary(raw string) (float64, int) {
	if strings.TrimSpace(raw) == "" {
		return 0, 0
	}
	var list []struct {
		Rating float64 `json:"rating"`
	}
	if err := json.Unmarshal([]byte(raw), &list); err != nil || len(list) == 0 {
		return 0, 0
	}
	sum := 0.0
	for _, r := range list {
		if r.Rating > 0 {
			sum += r.Rating
		}
	}
	if sum == 0 {
		return 0, len(list)
	}
	return math.Round((sum/float64(len(list)))*10) / 10, len(list)
}

func GetPublicMarketplace(c *gin.Context) {
	q := strings.ToLower(strings.TrimSpace(c.Query("q")))
	cityFilter := strings.ToLower(strings.TrimSpace(c.Query("city")))
	catFilter := strings.ToLower(strings.TrimSpace(c.Query("category")))

	var userLat, userLng float64
	hasGeo := false
	if latStr, lngStr := strings.TrimSpace(c.Query("lat")), strings.TrimSpace(c.Query("lng")); latStr != "" && lngStr != "" {
		if lat, err1 := strconv.ParseFloat(latStr, 64); err1 == nil {
			if lng, err2 := strconv.ParseFloat(lngStr, 64); err2 == nil {
				userLat, userLng, hasGeo = lat, lng, true
			}
		}
	}

	var salons []db.Salon
	if err := db.DB.
		Preload("Services", "status = ?", "active").
		Where("marketplace_listed = true").
		Order("created_at desc").
		Limit(200).
		Find(&salons).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao carregar vitrine de estabelecimentos."})
		return
	}

	now := time.Now()
	items := make([]marketplaceSalonItem, 0, len(salons))

	for _, s := range salons {
		sub, err := db.CurrentSubscription(s.ID)
		if err != nil || !sub.AllowsAccess(now) {
			continue
		}

		if cityFilter != "" && !strings.Contains(strings.ToLower(s.Address.City), cityFilter) {
			continue
		}

		minPrice := 0.0
		topServices := make([]marketplaceServicePreview, 0, 4)
		matchesQuery := q == ""
		matchesCat := catFilter == "" || catFilter == "todos"

		if q != "" {
			haystack := strings.ToLower(strings.Join([]string{
				s.Name, s.Address.City, s.Address.District, s.Address.State,
			}, " "))
			if strings.Contains(haystack, q) {
				matchesQuery = true
			}
		}

		for _, svc := range s.Services {
			if svc.Price > 0 && (minPrice == 0 || svc.Price < minPrice) {
				minPrice = svc.Price
			}
			if q != "" && (strings.Contains(strings.ToLower(svc.Name), q) || strings.Contains(strings.ToLower(svc.Category), q)) {
				matchesQuery = true
			}
			if !matchesCat {
				target := strings.ToLower(svc.Name + " " + svc.Category)
				if strings.Contains(target, catFilter) {
					matchesCat = true
				}
			}
			if len(topServices) < 4 {
				topServices = append(topServices, marketplaceServicePreview{
					ID:       svc.ID,
					Name:     svc.Name,
					Price:    svc.Price,
					Duration: svc.Duration,
					Category: svc.Category,
				})
			}
		}

		if !matchesQuery || !matchesCat {
			continue
		}

		addrParts := make([]string, 0, 3)
		if d := strings.TrimSpace(s.Address.District); d != "" {
			addrParts = append(addrParts, d)
		}
		if city := strings.TrimSpace(s.Address.City); city != "" {
			if st := strings.TrimSpace(s.Address.State); st != "" {
				addrParts = append(addrParts, fmt.Sprintf("%s - %s", city, st))
			} else {
				addrParts = append(addrParts, city)
			}
		}

		var dist *float64
		if hasGeo && s.Latitude != nil && s.Longitude != nil {
			d := haversineKm(userLat, userLng, *s.Latitude, *s.Longitude)
			dist = &d
		}

		rating, reviewsCount := parseSalonReviewsSummary(s.ReviewsRaw)

		items = append(items, marketplaceSalonItem{
			ID:            s.ID,
			Slug:          s.Slug,
			Name:          s.Name,
			Logo:          s.Logo,
			Cover:         s.Cover,
			MainColor:     s.MainColor,
			City:          s.Address.City,
			District:      s.Address.District,
			State:         s.Address.State,
			AddressLine:   strings.Join(addrParts, " · "),
			Latitude:      s.Latitude,
			Longitude:     s.Longitude,
			DistanceKm:    dist,
			MinPrice:      minPrice,
			ServicesCount: len(s.Services),
			TopServices:   topServices,
			Rating:        rating,
			ReviewsCount:  reviewsCount,
		})
	}

	if hasGeo {
		sort.SliceStable(items, func(i, j int) bool {
			di, dj := items[i].DistanceKm, items[j].DistanceKm
			if di != nil && dj != nil {
				return *di < *dj
			}
			if di != nil {
				return true
			}
			return false
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"salons": items,
		"total":  len(items),
	})
}
