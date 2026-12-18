package handler

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"belezapura_go_api/internal/db"
	"belezapura_go_api/internal/whatsapp"
)

func requireFlashFillEnabled(c *gin.Context, salonID string) (db.Salon, bool) {
	var salon db.Salon
	if err := db.DB.First(&salon, "id = ?", salonID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Salão não encontrado."})
		return salon, false
	}
	if !salon.FlashFillEnabled {
		c.JSON(http.StatusForbidden, gin.H{"error": "Módulo Preenchimento Relâmpago não habilitado para este salão."})
		return salon, false
	}
	return salon, true
}

func randomFlashToken() string {
	b := make([]byte, 12)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func GetFlashFill(c *gin.Context) {
	salonID := c.GetString("salonId")
	var salon db.Salon
	if err := db.DB.First(&salon, "id = ?", salonID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Salão não encontrado."})
		return
	}
	if !salon.FlashFillEnabled {
		c.JSON(http.StatusOK, gin.H{"enabled": false})
		return
	}

	now := time.Now()
	var cancelled []db.Appointment
	_ = db.DB.Preload("Service").Preload("Professional").
		Where("salon_id = ? AND status = ? AND date >= ?", salonID, "cancelled", now).
		Order("date asc").Limit(30).Find(&cancelled).Error

	var waitlist []db.WaitlistEntry
	_ = db.DB.Where("salon_id = ?", salonID).Order("created_at desc").Limit(100).Find(&waitlist).Error

	var offers []db.FlashFillOffer
	_ = db.DB.Where("salon_id = ?", salonID).Order("created_at desc").Limit(50).Find(&offers).Error

	offerByAppt := make(map[string]bool)
	for _, o := range offers {
		if o.AppointmentID != nil && (o.Status == "open" || o.Status == "held" || o.Status == "claimed") {
			offerByAppt[*o.AppointmentID] = true
		}
	}

	availableCancelled := make([]db.Appointment, 0)
	for _, a := range cancelled {
		if !offerByAppt[a.ID] {
			availableCancelled = append(availableCancelled, a)
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"enabled":        true,
		"cancelledSlots": availableCancelled,
		"waitlist":       waitlist,
		"offers":         offers,
		"bookingBaseUrl": salonBookingURL(salon.Slug),
		"whatsappActive": salon.WhatsAppEnabled,
	})
}

func AddWaitlistEntry(c *gin.Context) {
	salonID := c.GetString("salonId")
	if _, ok := requireFlashFillEnabled(c, salonID); !ok {
		return
	}
	createWaitlistEntryForSalon(c, salonID)
}

func PublicJoinWaitlist(c *gin.Context) {
	var body struct {
		SalonID         string  `json:"salonId" binding:"required"`
		ServiceID       *string `json:"serviceId"`
		ProfessionalID  *string `json:"professionalId"`
		ClientName      string  `json:"clientName" binding:"required,max=120"`
		ClientPhone     string  `json:"clientPhone" binding:"required,max=30"`
		PreferredDate   string  `json:"preferredDate" binding:"max=20"`
		PreferredPeriod string  `json:"preferredPeriod" binding:"max=20"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe nome e WhatsApp para entrar na lista de espera."})
		return
	}
	s, ok := publicSalon(c, body.SalonID)
	if !ok {
		return
	}
	if !s.FlashFillEnabled {
		c.JSON(http.StatusForbidden, gin.H{"error": "Lista de espera não habilitada para este salão."})
		return
	}

	period := strings.TrimSpace(body.PreferredPeriod)
	if period == "" {
		period = "qualquer"
	}
	entry := db.WaitlistEntry{
		SalonID:         s.ID,
		ServiceID:       body.ServiceID,
		ProfessionalID:  body.ProfessionalID,
		ClientName:      strings.TrimSpace(body.ClientName),
		ClientPhone:     strings.TrimSpace(body.ClientPhone),
		PreferredDate:   strings.TrimSpace(body.PreferredDate),
		PreferredPeriod: period,
		Status:          "waiting",
	}
	if err := db.DB.Create(&entry).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao entrar na lista de espera."})
		return
	}
	c.JSON(http.StatusCreated, entry)
}

func createWaitlistEntryForSalon(c *gin.Context, salonID string) {
	var body struct {
		ServiceID       *string `json:"serviceId"`
		ProfessionalID  *string `json:"professionalId"`
		ClientName      string  `json:"clientName" binding:"required,max=120"`
		ClientPhone     string  `json:"clientPhone" binding:"required,max=30"`
		PreferredDate   string  `json:"preferredDate" binding:"max=20"`
		PreferredPeriod string  `json:"preferredPeriod" binding:"max=20"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe nome e telefone da cliente."})
		return
	}
	period := strings.TrimSpace(body.PreferredPeriod)
	if period == "" {
		period = "qualquer"
	}
	entry := db.WaitlistEntry{
		SalonID:         salonID,
		ServiceID:       body.ServiceID,
		ProfessionalID:  body.ProfessionalID,
		ClientName:      strings.TrimSpace(body.ClientName),
		ClientPhone:     strings.TrimSpace(body.ClientPhone),
		PreferredDate:   strings.TrimSpace(body.PreferredDate),
		PreferredPeriod: period,
		Status:          "waiting",
	}
	if err := db.DB.Create(&entry).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao adicionar na lista de espera."})
		return
	}
	c.JSON(http.StatusCreated, entry)
}

func DeleteWaitlistEntry(c *gin.Context) {
	salonID := c.GetString("salonId")
	if _, ok := requireFlashFillEnabled(c, salonID); !ok {
		return
	}
	res := db.DB.Where("id = ? AND salon_id = ?", c.Param("id"), salonID).Delete(&db.WaitlistEntry{})
	if res.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao remover entrada."})
		return
	}
	if res.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Entrada não encontrada."})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true})
}

func CreateFlashFillOffer(c *gin.Context) {
	salonID := c.GetString("salonId")
	salon, ok := requireFlashFillEnabled(c, salonID)
	if !ok {
		return
	}

	var body struct {
		AppointmentID   *string `json:"appointmentId"`
		ServiceID       string  `json:"serviceId" binding:"required,uuid"`
		ProfessionalID  string  `json:"professionalId" binding:"required,uuid"`
		SlotDate        string  `json:"slotDate" binding:"required"`
		DiscountPercent int     `json:"discountPercent"`
		ExpiresHours    int     `json:"expiresHours"`
		NotifyWaitlist  bool    `json:"notifyWaitlist"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos para campanha relâmpago."})
		return
	}

	var svc db.Service
	if err := db.DB.Where("id = ? AND salon_id = ?", body.ServiceID, salonID).First(&svc).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Serviço não encontrado neste salão."})
		return
	}
	var pro db.Professional
	if err := db.DB.Where("id = ? AND salon_id = ?", body.ProfessionalID, salonID).First(&pro).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Profissional não encontrado neste salão."})
		return
	}

	slotDate, err := time.Parse(time.RFC3339, body.SlotDate)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Data/hora do horário inválido."})
		return
	}
	dur := svc.Duration
	if dur <= 0 {
		dur = 60
	}
	endsAt := slotDate.Add(time.Duration(dur) * time.Minute)

	discount := body.DiscountPercent
	if discount < 0 {
		discount = 0
	}
	if discount > 70 {
		discount = 70
	}
	expHours := body.ExpiresHours
	if expHours <= 0 {
		expHours = 6
	}
	expiresAt := time.Now().Add(time.Duration(expHours) * time.Hour)
	if expiresAt.After(slotDate) {
		expiresAt = slotDate
	}

	offer := db.FlashFillOffer{
		SalonID:         salonID,
		AppointmentID:   body.AppointmentID,
		ServiceID:       svc.ID,
		ProfessionalID:  pro.ID,
		SlotDate:        slotDate,
		EndsAt:          endsAt,
		DiscountPercent: discount,
		Token:           randomFlashToken(),
		Status:          "open",
		ExpiresAt:       expiresAt,
	}
	if err := db.DB.Create(&offer).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar oferta relâmpago."})
		return
	}

	claimURL := fmt.Sprintf("%s?flash=%s", salonBookingURL(salon.Slug), offer.Token)
	type notifyLink struct {
		ClientName  string `json:"clientName"`
		WhatsAppURL string `json:"whatsappUrl"`
		SentAuto    bool   `json:"sentAuto"`
	}
	notifications := make([]notifyLink, 0)

	if body.NotifyWaitlist {
		var entries []db.WaitlistEntry
		_ = db.DB.Where("salon_id = ? AND status = ?", salonID, "waiting").Order("created_at asc").Limit(20).Find(&entries).Error
		loc, _ := salonLocation(salon)
		localSlot := slotDate.In(loc).Format("02/01 às 15:04")
		discountTxt := ""
		if discount > 0 {
			discountTxt = fmt.Sprintf(" com %d%% OFF", discount)
		}
		for _, entry := range entries {
			msg := fmt.Sprintf(
				"Olá, %s! ⚡ Surgiu uma vaga relâmpago no *%s* para *%s* com *%s* em *%s*%s. Garanta antes que acabe: %s",
				entry.ClientName, salon.Name, svc.Name, pro.Name, localSlot, discountTxt, claimURL,
			)
			clean := whatsapp.CleanPhoneNumber(entry.ClientPhone)
			sentAuto := false
			if salon.WhatsAppEnabled && len(clean) >= 12 && consumeWhatsAppQuota(salonID) {
				if whatsapp.SendTextMessage(clean, msg) == nil {
					sentAuto = true
					_ = db.DB.Model(&entry).Update("status", "notified").Error
				}
			}
			waURL := ""
			if len(clean) >= 12 {
				waURL = fmt.Sprintf("https://wa.me/%s?text=%s", clean, url.QueryEscape(msg))
			}
			notifications = append(notifications, notifyLink{
				ClientName:  entry.ClientName,
				WhatsAppURL: waURL,
				SentAuto:    sentAuto,
			})
		}
	}

	c.JSON(http.StatusCreated, gin.H{
		"offer":         offer,
		"claimUrl":      claimURL,
		"notifications": notifications,
	})
}

func CancelFlashFillOffer(c *gin.Context) {
	salonID := c.GetString("salonId")
	if _, ok := requireFlashFillEnabled(c, salonID); !ok {
		return
	}
	res := db.DB.Model(&db.FlashFillOffer{}).Where("id = ? AND salon_id = ?", c.Param("id"), salonID).Update("status", "cancelled")
	if res.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao cancelar oferta."})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true})
}

func GetPublicFlashFillOffer(c *gin.Context) {
	token := strings.TrimSpace(c.Param("token"))
	var offer db.FlashFillOffer
	if err := db.DB.Where("token = ?", token).First(&offer).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Oferta relâmpago não encontrada."})
		return
	}
	var salon db.Salon
	if err := db.DB.First(&salon, "id = ?", offer.SalonID).Error; err != nil || !salon.FlashFillEnabled {
		c.JSON(http.StatusNotFound, gin.H{"error": "Oferta indisponível."})
		return
	}
	sub, err := db.CurrentSubscription(salon.ID)
	if err != nil || !sub.AllowsAccess(time.Now()) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Oferta indisponível."})
		return
	}
	if offer.Status != "open" && offer.Status != "held" {
		c.JSON(http.StatusGone, gin.H{"error": "Esta vaga relâmpago já foi preenchida ou encerrada."})
		return
	}
	if time.Now().After(offer.ExpiresAt) || time.Now().After(offer.SlotDate) {
		c.JSON(http.StatusGone, gin.H{"error": "Esta vaga relâmpago expirou."})
		return
	}

	var svc db.Service
	var pro db.Professional
	_ = db.DB.First(&svc, "id = ?", offer.ServiceID).Error
	_ = db.DB.First(&pro, "id = ?", offer.ProfessionalID).Error

	finalPrice := svc.Price
	if offer.DiscountPercent > 0 {
		finalPrice = finalPrice * (1 - float64(offer.DiscountPercent)/100.0)
	}

	c.JSON(http.StatusOK, gin.H{
		"offer": gin.H{
			"id":              offer.ID,
			"slotDate":        offer.SlotDate,
			"endsAt":          offer.EndsAt,
			"discountPercent": offer.DiscountPercent,
			"token":           offer.Token,
			"status":          offer.Status,
			"expiresAt":       offer.ExpiresAt,
		},
		"service": gin.H{
			"id":       svc.ID,
			"name":     svc.Name,
			"price":    svc.Price,
			"duration": svc.Duration,
			"cat":      svc.Category,
		},
		"professional": gin.H{
			"id":        pro.ID,
			"name":      pro.Name,
			"specialty": pro.Specialty,
			"avatar":    pro.Avatar,
		},
		"finalPrice": finalPrice,
	})
}

func ClaimPublicFlashFillOffer(c *gin.Context) {
	token := strings.TrimSpace(c.Param("token"))
	var body struct {
		ClientName  string `json:"clientName" binding:"required,max=120"`
		ClientPhone string `json:"clientPhone" binding:"required,max=30"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe seu nome e WhatsApp para garantir a vaga."})
		return
	}

	var createdAppt db.Appointment
	err := db.DB.Transaction(func(tx *gorm.DB) error {
		var offer db.FlashFillOffer
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("token = ?", token).First(&offer).Error; err != nil {
			return bookingError{http.StatusNotFound, "Oferta relâmpago não encontrada."}
		}
		var salon db.Salon
		if err := tx.First(&salon, "id = ?", offer.SalonID).Error; err != nil || !salon.FlashFillEnabled {
			return bookingError{http.StatusNotFound, "Oferta indisponível."}
		}
		var sub db.Subscription
		if err := tx.Where("salon_id = ?", salon.ID).Order("created_at desc, id desc").First(&sub).Error; err != nil || !sub.AllowsAccess(time.Now()) {
			return bookingError{http.StatusNotFound, "Oferta indisponível."}
		}
		now := time.Now()
		if offer.Status != "open" && offer.Status != "held" {
			return bookingError{http.StatusConflict, "Esta vaga relâmpago já foi preenchida."}
		}
		if offer.Status == "held" && offer.HeldUntil != nil && now.Before(*offer.HeldUntil) && offer.HeldByPhone != strings.TrimSpace(body.ClientPhone) {
			return bookingError{http.StatusConflict, "Esta vaga está temporariamente reservada por outro cliente."}
		}
		if now.After(offer.ExpiresAt) || now.After(offer.SlotDate) {
			return bookingError{http.StatusGone, "Esta vaga relâmpago expirou."}
		}

		var overlap int64
		if err := tx.Model(&db.Appointment{}).
			Where("salon_id = ? AND professional_id = ? AND status IN ? AND date < ? AND ends_at > ?",
				offer.SalonID, offer.ProfessionalID, []string{"waiting", "confirmed"}, offer.EndsAt, offer.SlotDate).
			Count(&overlap).Error; err != nil {
			return err
		}
		if overlap > 0 {
			return bookingError{http.StatusConflict, "Este horário já foi ocupado."}
		}

		var svc db.Service
		if err := tx.First(&svc, "id = ?", offer.ServiceID).Error; err != nil {
			return err
		}
		finalPrice := svc.Price
		if offer.DiscountPercent > 0 {
			finalPrice = finalPrice * (1 - float64(offer.DiscountPercent)/100.0)
		}

		phone := strings.TrimSpace(body.ClientPhone)
		var client db.Client
		if err := tx.Where("salon_id = ? AND phone = ?", offer.SalonID, phone).First(&client).Error; err != nil {
			client = db.Client{
				SalonID: offer.SalonID,
				Name:    strings.TrimSpace(body.ClientName),
				Phone:   &phone,
				Status:  "active",
			}
			if err := tx.Create(&client).Error; err != nil {
				return err
			}
		}

		var deposit float64
		if salon.DepositPolicy != "none" && salon.DepositValue > 0 {
			if salon.DepositType == "fixed" {
				deposit = salon.DepositValue
			} else {
				deposit = finalPrice * (salon.DepositValue / 100.0)
			}
			if deposit > finalPrice {
				deposit = finalPrice
			}
		}
		createdAppt = db.Appointment{
			SalonID:        offer.SalonID,
			ClientID:       client.ID,
			ProfessionalID: offer.ProfessionalID,
			ServiceID:      offer.ServiceID,
			Date:           offer.SlotDate,
			EndsAt:         offer.EndsAt,
			Value:          finalPrice,
			Deposit:        deposit,
			Status:         "waiting",
		}
		if err := tx.Create(&createdAppt).Error; err != nil {
			return err
		}

		return tx.Model(&offer).Updates(map[string]interface{}{
			"status":                 "claimed",
			"claimed_appointment_id": createdAppt.ID,
		}).Error
	})
	if err != nil {
		bookingFailure(c, err)
		return
	}
	c.JSON(http.StatusCreated, gin.H{
		"appointment": gin.H{
			"id":      createdAppt.ID,
			"status":  createdAppt.Status,
			"date":    createdAppt.Date,
			"endsAt":  createdAppt.EndsAt,
			"value":   createdAppt.Value,
			"deposit": createdAppt.Deposit,
		},
		"message": "Vaga relâmpago garantida!",
	})
}
