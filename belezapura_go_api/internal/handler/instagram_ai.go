package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"belezapura_go_api/internal/db"
)

type aiSuggestedService struct {
	Name     string  `json:"name"`
	Price    float64 `json:"price"`
	Duration int     `json:"duration"`
	Category string  `json:"category"`
}

type instagramAIResult struct {
	Headline       string               `json:"headline"`
	Bio            string               `json:"bio"`
	SuggestedColor string               `json:"suggestedColor"`
	Services       []aiSuggestedService `json:"services"`
	Source         string               `json:"source"`
}

func requireInstagramAIEnabled(c *gin.Context, salonID string) (db.Salon, bool) {
	var salon db.Salon
	if err := db.DB.First(&salon, "id = ?", salonID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Salão não encontrado."})
		return salon, false
	}
	if !salon.InstagramAIEnabled {
		c.JSON(http.StatusForbidden, gin.H{"error": "Módulo Modo Instagram com IA não habilitado para este salão."})
		return salon, false
	}
	return salon, true
}

var priceLineRe = regexp.MustCompile(`(?i)^[-•*]?\s*([^:\-\dR$][^:\-–—]{2,60}?)\s*(?:[:\-–—]|R\$|\s)\s*(?:R\$\s*)?(\d+(?:[.,]\d{1,2})?)\s*(?:reais)?(?:\s*[\(\[]?(\d{2,3})\s*min[\)\]]?)?`)

func fallbackParseInstagram(salonName, handle, bioText, priceListText string) instagramAIResult {
	services := make([]aiSuggestedService, 0)
	for _, rawLine := range strings.Split(priceListText, "\n") {
		line := strings.TrimSpace(rawLine)
		if line == "" {
			continue
		}
		m := priceLineRe.FindStringSubmatch(line)
		if len(m) >= 3 {
			name := strings.TrimSpace(m[1])
			priceStr := strings.ReplaceAll(m[2], ",", ".")
			price, err := strconv.ParseFloat(priceStr, 64)
			if err != nil || price <= 0 {
				continue
			}
			dur := 60
			if len(m) >= 4 && m[3] != "" {
				if d, err := strconv.Atoi(m[3]); err == nil && d >= 10 && d <= 480 {
					dur = d
				}
			}
			services = append(services, aiSuggestedService{
				Name:     name,
				Price:    price,
				Duration: dur,
				Category: "Serviços",
			})
		}
	}

	headline := fmt.Sprintf("%s — Agende seu horário online 24h", salonName)
	bio := strings.TrimSpace(bioText)
	if bio == "" {
		if handle != "" {
			bio = fmt.Sprintf("Atendimento exclusivo @%s. Escolha seu procedimento e garanta seu horário pelo Pix.", strings.TrimPrefix(handle, "@"))
		} else {
			bio = "Escolha seu procedimento favorito, selecione o horário e confirme sua reserva com praticidade."
		}
	}

	color := "#C86D7D"
	lower := strings.ToLower(bioText + " " + priceListText)
	switch {
	case strings.Contains(lower, "bronze"):
		color = "#B8614A"
	case strings.Contains(lower, "spa") || strings.Contains(lower, "massag"):
		color = "#7DC198"
	case strings.Contains(lower, "cílio") || strings.Contains(lower, "sobrancelha"):
		color = "#9B7EA8"
	}

	return instagramAIResult{
		Headline:       headline,
		Bio:            bio,
		SuggestedColor: color,
		Services:       services,
		Source:         "structured_parser",
	}
}

func callGeminiInstagram(ctx context.Context, apiKey, salonName, handle, bioText, priceListText string) (instagramAIResult, bool) {
	model := strings.TrimSpace(os.Getenv("GEMINI_MODEL"))
	if model == "" {
		model = "gemini-2.0-flash"
	}
	prompt := fmt.Sprintf(`Você é um especialista em marketing para salões de beleza e clínicas de estética no Brasil.
Com base nos dados abaixo do salão "%s" (@%s):
Bio/Legenda: %s
Tabela de preços colada:
%s

Retorne APENAS um JSON válido com:
- "headline": título curto e elegante para a página (máx 70 caracteres)
- "bio": descrição acolhedora para a página pública (máx 180 caracteres)
- "suggestedColor": uma cor hex elegante entre "#C86D7D", "#B8614A", "#9B7EA8", "#7DC198", "#E11D48"
- "services": lista de objetos {"name": string, "price": number, "duration": number (em minutos), "category": string}`,
		salonName, strings.TrimPrefix(handle, "@"), bioText, priceListText)

	reqBody, _ := json.Marshal(map[string]interface{}{
		"contents": []map[string]interface{}{
			{"parts": []map[string]string{{"text": prompt}}},
		},
		"generationConfig": map[string]interface{}{
			"responseMimeType": "application/json",
		},
	})

	endpoint := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s", model, apiKey)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(reqBody))
	if err != nil {
		return instagramAIResult{}, false
	}
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 12 * time.Second}
	resp, err := client.Do(req)
	if err != nil || resp.StatusCode >= 400 {
		if resp != nil {
			resp.Body.Close()
		}
		return instagramAIResult{}, false
	}
	defer resp.Body.Close()

	var gemResp struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&gemResp); err != nil {
		return instagramAIResult{}, false
	}
	if len(gemResp.Candidates) == 0 || len(gemResp.Candidates[0].Content.Parts) == 0 {
		return instagramAIResult{}, false
	}

	var parsed instagramAIResult
	if err := json.Unmarshal([]byte(gemResp.Candidates[0].Content.Parts[0].Text), &parsed); err != nil {
		return instagramAIResult{}, false
	}
	parsed.Source = "gemini"
	return parsed, true
}

func GenerateInstagramLanding(c *gin.Context) {
	salonID := c.GetString("salonId")
	salon, ok := requireInstagramAIEnabled(c, salonID)
	if !ok {
		return
	}

	var body struct {
		InstagramHandle string `json:"instagramHandle" binding:"max=100"`
		BioText         string `json:"bioText" binding:"max=2000"`
		PriceListText   string `json:"priceListText" binding:"max=4000"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos para geração assistida."})
		return
	}

	apiKey := strings.TrimSpace(os.Getenv("GEMINI_API_KEY"))
	if apiKey != "" {
		if res, ok := callGeminiInstagram(c.Request.Context(), apiKey, salon.Name, body.InstagramHandle, body.BioText, body.PriceListText); ok {
			c.JSON(http.StatusOK, res)
			return
		}
	}

	res := fallbackParseInstagram(salon.Name, body.InstagramHandle, body.BioText, body.PriceListText)
	c.JSON(http.StatusOK, res)
}

func ApplyInstagramLanding(c *gin.Context) {
	salonID := c.GetString("salonId")
	salon, ok := requireInstagramAIEnabled(c, salonID)
	if !ok {
		return
	}

	var body struct {
		InstagramHandle string               `json:"instagramHandle" binding:"max=100"`
		MainColor       string               `json:"mainColor" binding:"max=20"`
		GalleryImages   []string             `json:"galleryImages"`
		Services        []aiSuggestedService `json:"services"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos para aplicar identidade."})
		return
	}

	createdServices := 0
	err := db.DB.Transaction(func(tx *gorm.DB) error {
		updates := map[string]interface{}{}
		if h := strings.TrimPrefix(strings.TrimSpace(body.InstagramHandle), "@"); h != "" {
			updates["instagram"] = h
		}
		if col := strings.TrimSpace(body.MainColor); strings.HasPrefix(col, "#") && len(col) == 7 {
			updates["main_color"] = col
		}
		if len(body.GalleryImages) > 0 {
			imgs := body.GalleryImages
			if len(imgs) > 6 {
				imgs = imgs[:6]
			}
			if raw, err := json.Marshal(imgs); err == nil {
				updates["gallery"] = string(raw)
			}
		}
		if len(updates) > 0 {
			if err := tx.Model(&salon).Updates(updates).Error; err != nil {
				return err
			}
		}

		for _, s := range body.Services {
			name := strings.TrimSpace(s.Name)
			if name == "" || s.Price <= 0 {
				continue
			}
			var count int64
			if err := tx.Model(&db.Service{}).Where("salon_id = ? AND LOWER(name) = LOWER(?)", salonID, name).Count(&count).Error; err != nil {
				return err
			}
			if count > 0 {
				continue
			}
			dur := s.Duration
			if dur < 10 || dur > 480 {
				dur = 60
			}
			cat := strings.TrimSpace(s.Category)
			if cat == "" {
				cat = "Serviços"
			}
			svc := db.Service{
				SalonID:  salonID,
				Name:     name,
				Price:    s.Price,
				Duration: dur,
				Category: cat,
				Status:   "active",
			}
			if err := tx.Create(&svc).Error; err != nil {
				return err
			}
			createdServices++
		}
		return nil
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao aplicar alterações na página do salão."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":         true,
		"createdServices": createdServices,
	})
}
