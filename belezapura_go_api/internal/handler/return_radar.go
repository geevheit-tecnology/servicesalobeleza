package handler

import (
	"fmt"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"belezapura_go_api/internal/db"
	"belezapura_go_api/internal/whatsapp"
)

const defaultReturnRadarTemplate = "Olá, {{cliente}}! ✨ Já faz {{dias}} dias desde sua última visita ao {{salao}}. Que tal reservar seu próximo horário com facilidade? Acesse: {{link}}"

func requireReturnRadarEnabled(c *gin.Context, salonID string) (db.Salon, bool) {
	var salon db.Salon
	if err := db.DB.First(&salon, "id = ?", salonID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Salão não encontrado."})
		return salon, false
	}
	if !salon.ReturnRadarEnabled {
		c.JSON(http.StatusForbidden, gin.H{"error": "Módulo Radar de Retorno não habilitado para este salão."})
		return salon, false
	}
	return salon, true
}

func getOrInitReturnRadarConfig(salonID string) db.ReturnRadarConfig {
	var cfg db.ReturnRadarConfig
	if err := db.DB.Where("salon_id = ?", salonID).First(&cfg).Error; err == nil {
		if strings.TrimSpace(cfg.MessageTemplate) == "" {
			cfg.MessageTemplate = defaultReturnRadarTemplate
		}
		if cfg.DefaultDays < 7 {
			cfg.DefaultDays = 30
		}
		return cfg
	}
	cfg = db.ReturnRadarConfig{
		SalonID:         salonID,
		DefaultDays:     30,
		MessageTemplate: defaultReturnRadarTemplate,
		AutoSend:        false,
		UpdatedAt:       time.Now(),
	}
	_ = db.DB.Create(&cfg).Error
	return cfg
}

func salonBookingURL(slug string) string {
	base := strings.TrimRight(strings.TrimSpace(os.Getenv("PUBLIC_WEB_URL")), "/")
	if base == "" {
		base = "https://servicesalobeleza.vercel.app"
	}
	return fmt.Sprintf("%s/s/%s", base, slug)
}

func renderReturnMessage(template, clientName, salonName, link string, days int) string {
	msg := template
	if strings.TrimSpace(msg) == "" {
		msg = defaultReturnRadarTemplate
	}
	msg = strings.ReplaceAll(msg, "{{cliente}}", clientName)
	msg = strings.ReplaceAll(msg, "{{salao}}", salonName)
	msg = strings.ReplaceAll(msg, "{{dias}}", fmt.Sprintf("%d", days))
	msg = strings.ReplaceAll(msg, "{{link}}", link)
	return msg
}

type eligibleReturnClient struct {
	ID               string     `json:"id"`
	Name             string     `json:"name"`
	Phone            string     `json:"phone"`
	LastVisit        *time.Time `json:"lastVisit"`
	DaysSinceVisit   int        `json:"daysSinceVisit"`
	Visits           int        `json:"visits"`
	TotalSpent       float64    `json:"totalSpent"`
	SuggestedMessage string     `json:"suggestedMessage"`
	WhatsAppURL      string     `json:"whatsappUrl"`
}

func GetReturnRadar(c *gin.Context) {
	salonID := c.GetString("salonId")
	var salon db.Salon
	if err := db.DB.First(&salon, "id = ?", salonID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Salão não encontrado."})
		return
	}
	if !salon.ReturnRadarEnabled {
		c.JSON(http.StatusOK, gin.H{"enabled": false})
		return
	}

	cfg := getOrInitReturnRadarConfig(salonID)
	now := time.Now()
	cutoff := now.AddDate(0, 0, -cfg.DefaultDays)

	var clients []db.Client
	_ = db.DB.Where("salon_id = ? AND status = ? AND last_visit IS NOT NULL AND last_visit <= ?", salonID, "active", cutoff).
		Order("last_visit asc").
		Limit(100).
		Find(&clients).Error

	// Clientes com agendamento futuro não entram no radar
	var futureClientIDs []string
	_ = db.DB.Model(&db.Appointment{}).
		Where("salon_id = ? AND date >= ? AND status IN ?", salonID, now, []string{"waiting", "confirmed"}).
		Distinct("client_id").
		Pluck("client_id", &futureClientIDs).Error
	futureMap := make(map[string]bool, len(futureClientIDs))
	for _, cid := range futureClientIDs {
		futureMap[cid] = true
	}

	// Clientes já acionados dentro do ciclo atual também são filtrados
	var recentDispatchedIDs []string
	_ = db.DB.Model(&db.ReturnRadarDispatch{}).
		Where("salon_id = ? AND sent_at >= ? AND status IN ?", salonID, cutoff, []string{"sent", "manual"}).
		Distinct("client_id").
		Pluck("client_id", &recentDispatchedIDs).Error
	recentMap := make(map[string]bool, len(recentDispatchedIDs))
	for _, cid := range recentDispatchedIDs {
		recentMap[cid] = true
	}

	link := salonBookingURL(salon.Slug)
	eligible := make([]eligibleReturnClient, 0)
	for _, cl := range clients {
		if futureMap[cl.ID] || recentMap[cl.ID] || cl.LastVisit == nil {
			continue
		}
		daysSince := int(now.Sub(*cl.LastVisit).Hours() / 24)
		phone := ""
		if cl.Phone != nil {
			phone = *cl.Phone
		}
		msg := renderReturnMessage(cfg.MessageTemplate, cl.Name, salon.Name, link, daysSince)
		waURL := ""
		clean := whatsapp.CleanPhoneNumber(phone)
		if len(clean) >= 12 {
			waURL = fmt.Sprintf("https://wa.me/%s?text=%s", clean, url.QueryEscape(msg))
		}
		eligible = append(eligible, eligibleReturnClient{
			ID:               cl.ID,
			Name:             cl.Name,
			Phone:            phone,
			LastVisit:        cl.LastVisit,
			DaysSinceVisit:   daysSince,
			Visits:           cl.Visits,
			TotalSpent:       cl.TotalSpent,
			SuggestedMessage: msg,
			WhatsAppURL:      waURL,
		})
	}

	var dispatches []db.ReturnRadarDispatch
	_ = db.DB.Where("salon_id = ?", salonID).Order("sent_at desc").Limit(25).Find(&dispatches).Error

	c.JSON(http.StatusOK, gin.H{
		"enabled":         true,
		"config":          cfg,
		"returnLink":      link,
		"whatsappEnabled": salon.WhatsAppEnabled,
		"eligible":        eligible,
		"dispatches":      dispatches,
	})
}

func UpdateReturnRadarConfig(c *gin.Context) {
	salonID := c.GetString("salonId")
	if _, ok := requireReturnRadarEnabled(c, salonID); !ok {
		return
	}

	var body struct {
		DefaultDays     int    `json:"defaultDays"`
		MessageTemplate string `json:"messageTemplate"`
		AutoSend        bool   `json:"autoSend"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Configuração inválida."})
		return
	}
	if body.DefaultDays < 7 || body.DefaultDays > 365 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "O intervalo de retorno deve ser entre 7 e 365 dias."})
		return
	}
	tpl := strings.TrimSpace(body.MessageTemplate)
	if tpl == "" || len(tpl) > 800 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe um modelo de mensagem válido (até 800 caracteres)."})
		return
	}

	cfg := getOrInitReturnRadarConfig(salonID)
	if err := db.DB.Model(&cfg).Updates(map[string]interface{}{
		"default_days":     body.DefaultDays,
		"message_template": tpl,
		"auto_send":        body.AutoSend,
		"updated_at":       time.Now(),
	}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao salvar configuração do Radar de Retorno."})
		return
	}
	_ = db.DB.First(&cfg, "id = ?", cfg.ID).Error
	c.JSON(http.StatusOK, cfg)
}

func SendReturnRadarDispatch(c *gin.Context) {
	salonID := c.GetString("salonId")
	salon, ok := requireReturnRadarEnabled(c, salonID)
	if !ok {
		return
	}

	var body struct {
		ClientID string `json:"clientId" binding:"required,uuid"`
		Channel  string `json:"channel"` // auto | manual
		Message  string `json:"message"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe um cliente válido."})
		return
	}

	var client db.Client
	if err := db.DB.Where("id = ? AND salon_id = ?", body.ClientID, salonID).First(&client).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Cliente não encontrado neste salão."})
		return
	}

	cfg := getOrInitReturnRadarConfig(salonID)
	daysSince := cfg.DefaultDays
	if client.LastVisit != nil {
		daysSince = int(time.Since(*client.LastVisit).Hours() / 24)
	}
	link := salonBookingURL(salon.Slug)
	msg := strings.TrimSpace(body.Message)
	if msg == "" {
		msg = renderReturnMessage(cfg.MessageTemplate, client.Name, salon.Name, link, daysSince)
	}

	phone := ""
	if client.Phone != nil {
		phone = *client.Phone
	}
	cleanPhone := whatsapp.CleanPhoneNumber(phone)

	status := "manual"
	if body.Channel == "auto" {
		if len(cleanPhone) < 12 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Cliente sem telefone WhatsApp válido."})
			return
		}
		if !consumeWhatsAppQuota(salonID) {
			c.JSON(http.StatusForbidden, gin.H{"error": "WhatsApp automático indisponível ou franquia mensal esgotada para este salão."})
			return
		}
		if err := whatsapp.SendTextMessage(cleanPhone, msg); err != nil {
			_ = db.DB.Create(&db.ReturnRadarDispatch{
				SalonID:  salonID,
				ClientID: client.ID,
				Channel:  "whatsapp",
				Status:   "failed",
				Message:  msg,
				SentAt:   time.Now(),
			}).Error
			c.JSON(http.StatusBadGateway, gin.H{"error": "Falha ao enviar mensagem pelo gateway WhatsApp."})
			return
		}
		status = "sent"
	}

	dispatch := db.ReturnRadarDispatch{
		SalonID:  salonID,
		ClientID: client.ID,
		Channel:  "whatsapp",
		Status:   status,
		Message:  msg,
		SentAt:   time.Now(),
	}
	if err := db.DB.Create(&dispatch).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao registrar disparo."})
		return
	}

	waURL := ""
	if len(cleanPhone) >= 12 {
		waURL = fmt.Sprintf("https://wa.me/%s?text=%s", cleanPhone, url.QueryEscape(msg))
	}

	c.JSON(http.StatusCreated, gin.H{
		"dispatch":    dispatch,
		"whatsappUrl": waURL,
	})
}
