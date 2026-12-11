package handler

import (
	"fmt"
	"math"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"belezapura_go_api/internal/db"
	"belezapura_go_api/internal/mailer"
	"belezapura_go_api/internal/whatsapp"
)

const defaultExtraUserPrice = 29.90

func currentExtraUserPrice() float64 {
	ensureSystemSettingsColumns()
	var settings db.SystemSettings
	if err := db.DB.First(&settings).Error; err == nil && settings.ExtraUserPrice > 0 {
		return settings.ExtraUserPrice
	}
	return defaultExtraUserPrice
}

func addonTypeLabel(addonType string) string {
	switch addonType {
	case "extra_user":
		return "Usuário Extra Avulso"
	case "whatsapp_ai":
		return "WhatsApp com IA"
	default:
		return addonType
	}
}

func normalizeAddonRequestStatus(status string) string {
	switch strings.ToLower(strings.TrimSpace(status)) {
	case "pending", "pendente":
		return "pending"
	case "in_progress", "em_atendimento", "em atendimento":
		return "in_progress"
	case "completed", "concluido", "concluído":
		return "completed"
	default:
		return ""
	}
}

func addonStatusLabel(status string) string {
	switch status {
	case "pending":
		return "Pendente"
	case "in_progress":
		return "Em atendimento"
	case "completed":
		return "Concluído"
	default:
		return status
	}
}

func extractContactChannels(contact string) (email string, phone string) {
	c := strings.TrimSpace(contact)
	if c == "" {
		return "", ""
	}
	if strings.Contains(c, "@") && !strings.ContainsAny(c, " \t\r\n") {
		return c, ""
	}
	digits := whatsapp.CleanPhoneNumber(c)
	if len(digits) >= 12 {
		return "", c
	}
	return "", ""
}

func resolveClientNotificationChannels(req db.AddonRequest) (email string, phone string) {
	email, phone = extractContactChannels(req.Contact)
	if req.SalonID != nil && *req.SalonID != "" {
		if email == "" {
			var owner db.User
			if err := db.DB.Where("salon_id = ? AND role = ?", *req.SalonID, "owner").Order("created_at asc").First(&owner).Error; err == nil {
				email = strings.TrimSpace(owner.Email)
			}
		}
		if phone == "" {
			var salon db.Salon
			if err := db.DB.Select("phone").First(&salon, "id = ?", *req.SalonID).Error; err == nil && salon.Phone != nil {
				phone = strings.TrimSpace(*salon.Phone)
			}
		}
	}
	return email, phone
}

func notifyClientOfAddonRequestCreated(req db.AddonRequest) {
	email, phone := resolveClientNotificationChannels(req)
	itemLabel := addonTypeLabel(req.AddonType)

	if email != "" {
		mailer.SendAddonRequestClientConfirmation(email, req.ClientName, req.CompanyName, itemLabel, req.Quantity, req.TotalPrice)
	}
	if phone != "" {
		priceSummary := "Sob orçamento"
		if req.TotalPrice > 0 {
			priceSummary = fmt.Sprintf("R$ %s/mês", formatMoney(req.TotalPrice))
		}
		msg := fmt.Sprintf(
			"Olá, *%s*! ✨\n\nRecebemos sua solicitação de orçamento no *LotusControl* para *%s*:\n\n"+
				"➕ *Item:* %s\n"+
				"🔢 *Quantidade:* %d\n"+
				"💰 *Valor estimado:* %s\n"+
				"📌 *Status:* Pendente\n\n"+
				"Nossa equipe já foi notificada e entrará em contato em breve!",
			req.ClientName, req.CompanyName, itemLabel, req.Quantity, priceSummary,
		)
		go func() {
			_ = whatsapp.SendTextMessage(phone, msg)
		}()
	}
}

func notifyClientOfAddonRequestStatus(req db.AddonRequest, appliedExtras int) {
	email, phone := resolveClientNotificationChannels(req)
	itemLabel := addonTypeLabel(req.AddonType)
	statusLabel := addonStatusLabel(req.Status)

	if email != "" {
		mailer.SendAddonRequestClientStatusUpdate(email, req.ClientName, req.CompanyName, itemLabel, statusLabel, req.Quantity, appliedExtras)
	}
	if phone != "" {
		extraLine := ""
		if appliedExtras > 0 {
			extraLine = fmt.Sprintf("\n✅ *+%d usuário(s) extra(s)* já foram liberados automaticamente no seu painel!\n", appliedExtras)
		}
		msg := fmt.Sprintf(
			"Olá, *%s*! 🔔\n\nSua solicitação de *%s* (x%d) para *%s* foi atualizada para: *%s*.%s\nQualquer dúvida, estamos à disposição!",
			req.ClientName, itemLabel, req.Quantity, req.CompanyName, statusLabel, extraLine,
		)
		go func() {
			_ = whatsapp.SendTextMessage(phone, msg)
		}()
	}
}

func notifyAdminOfAddonRequest(req db.AddonRequest) {
	ensureSystemSettingsColumns()
	var settings db.SystemSettings
	_ = db.DB.First(&settings).Error

	itemLabel := addonTypeLabel(req.AddonType)
	planLabel := strings.TrimSpace(req.CurrentPlan)
	if planLabel == "" {
		planLabel = "Não informado"
	}

	adminEmail := strings.TrimSpace(settings.SupportEmail)
	if adminEmail == "" {
		adminEmail = strings.TrimSpace(os.Getenv("ADMIN_EMAIL"))
	}
	if adminEmail != "" {
		mailer.SendAddonRequestAdminNotification(
			adminEmail,
			req.ClientName,
			req.CompanyName,
			req.Contact,
			planLabel,
			itemLabel,
			req.Quantity,
			req.TotalPrice,
			req.Notes,
			req.CreatedAt,
		)
	}

	adminWhatsApp := strings.TrimSpace(settings.AdminWhatsApp)
	if adminWhatsApp == "" {
		adminWhatsApp = strings.TrimSpace(os.Getenv("ADMIN_WHATSAPP"))
	}
	if adminWhatsApp != "" {
		priceSummary := "Sob orçamento"
		if req.TotalPrice > 0 {
			priceSummary = fmt.Sprintf("R$ %s/mês", formatMoney(req.TotalPrice))
		}
		msg := fmt.Sprintf(
			"🔔 *Nova solicitação avulsa — LotusControl*\n\n"+
				"👤 *Cliente:* %s\n"+
				"🏢 *Empresa:* %s\n"+
				"📞 *Contato:* %s\n"+
				"📋 *Plano atual:* %s\n"+
				"➕ *Item:* %s\n"+
				"🔢 *Quantidade:* %d\n"+
				"💰 *Valor estimado:* %s\n"+
				"🕒 *Data/Hora:* %s",
			req.ClientName,
			req.CompanyName,
			req.Contact,
			planLabel,
			itemLabel,
			req.Quantity,
			priceSummary,
			req.CreatedAt.Format("02/01/2006 15:04"),
		)
		if strings.TrimSpace(req.Notes) != "" {
			msg += "\n📝 *Obs:* " + strings.TrimSpace(req.Notes)
		}
		go func() {
			_ = whatsapp.SendTextMessage(adminWhatsApp, msg)
		}()
	}
}

// GET /api/public/addons/config
func GetPublicAddonConfig(c *gin.Context) {
	ensureSystemSettingsColumns()
	var settings db.SystemSettings
	_ = db.DB.First(&settings).Error
	price := settings.ExtraUserPrice
	if price <= 0 {
		price = defaultExtraUserPrice
	}
	c.JSON(http.StatusOK, gin.H{
		"extraUserPrice": price,
		"supportEmail":   settings.SupportEmail,
	})
}

type addonRequestInput struct {
	ClientName  string `json:"clientName" binding:"required,max=140"`
	CompanyName string `json:"companyName" binding:"required,max=160"`
	Contact     string `json:"contact" binding:"required,max=140"`
	AddonType   string `json:"addonType" binding:"required,oneof=extra_user whatsapp_ai"`
	Quantity    int    `json:"quantity"`
	CurrentPlan string `json:"currentPlan" binding:"max=80"`
	Notes       string `json:"notes" binding:"max=2000"`
}

func saveAndNotifyAddonRequest(c *gin.Context, salonID *string, input addonRequestInput) {
	qty := input.Quantity
	if input.AddonType == "extra_user" {
		if qty < 1 {
			qty = 1
		}
		if qty > 100 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Informe uma quantidade entre 1 e 100 usuários extras."})
			return
		}
	} else {
		qty = 1
	}

	unitPrice := 0.0
	totalPrice := 0.0
	if input.AddonType == "extra_user" {
		unitPrice = currentExtraUserPrice()
		totalPrice = math.Round(unitPrice*float64(qty)*100) / 100
	}

	currentPlan := strings.TrimSpace(input.CurrentPlan)
	companyName := strings.TrimSpace(input.CompanyName)

	if salonID != nil && *salonID != "" {
		var salon db.Salon
		if err := db.DB.First(&salon, "id = ?", *salonID).Error; err == nil {
			if companyName == "" {
				companyName = salon.Name
			}
			plan, _ := salonPlanAndStatus(salon.ID)
			if plan.Name != "" {
				currentPlan = plan.Name
			}
		}
	}

	req := db.AddonRequest{
		SalonID:     salonID,
		AddonType:   input.AddonType,
		Quantity:    qty,
		UnitPrice:   unitPrice,
		TotalPrice:  totalPrice,
		ClientName:  strings.TrimSpace(input.ClientName),
		CompanyName: companyName,
		Contact:     strings.TrimSpace(input.Contact),
		CurrentPlan: currentPlan,
		Notes:       strings.TrimSpace(input.Notes),
		Status:      "pending",
	}

	if err := db.DB.Create(&req).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Não foi possível registrar a solicitação."})
		return
	}

	detail := fmt.Sprintf("Solicitação avulsa (%s x%d) de %s (%s) — Plano: %s", addonTypeLabel(req.AddonType), req.Quantity, req.ClientName, req.CompanyName, req.CurrentPlan)
	writeAuditLog(c, "ADDON_REQUEST_CREATED", req.CompanyName, detail, "info")
	notifyAdminOfAddonRequest(req)
	notifyClientOfAddonRequestCreated(req)

	c.JSON(http.StatusCreated, gin.H{
		"request": req,
		"message": "Solicitação registrada com sucesso! Nossa equipe recebeu o aviso e entrará em contato em breve.",
	})
}

// POST /api/public/addon-requests
func CreatePublicAddonRequest(c *gin.Context) {
	var body addonRequestInput
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Preencha nome, empresa, contato e tipo de adicional corretamente."})
		return
	}
	saveAndNotifyAddonRequest(c, nil, body)
}

// POST /api/salon/addon-requests (autenticado: vincula automaticamente ao salão e plano atual)
func CreateSalonAddonRequest(c *gin.Context) {
	var body addonRequestInput
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Preencha nome, empresa, contato e tipo de adicional corretamente."})
		return
	}
	salonID := c.GetString("salonId")
	var sid *string
	if salonID != "" {
		sid = &salonID
	}
	saveAndNotifyAddonRequest(c, sid, body)
}

// GET /api/salon/addon-requests
func ListSalonAddonRequests(c *gin.Context) {
	salonID := c.GetString("salonId")
	var list []db.AddonRequest
	if err := db.DB.Where("salon_id = ?", salonID).Order("created_at desc").Find(&list).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao carregar solicitações."})
		return
	}
	if list == nil {
		list = []db.AddonRequest{}
	}
	c.JSON(http.StatusOK, list)
}

// GET /api/superadmin/addon-requests
func GetSuperAdminAddonRequests(c *gin.Context) {
	statusFilter := normalizeAddonRequestStatus(c.Query("status"))
	query := db.DB.Order("created_at desc")
	if statusFilter != "" {
		query = query.Where("status = ?", statusFilter)
	}
	var list []db.AddonRequest
	if err := query.Find(&list).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao carregar solicitações avulsas."})
		return
	}
	if list == nil {
		list = []db.AddonRequest{}
	}
	c.JSON(http.StatusOK, list)
}

// PUT /api/superadmin/addon-requests/:id/status
func UpdateAddonRequestStatus(c *gin.Context) {
	id := c.Param("id")
	var body struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe o novo status."})
		return
	}
	normalized := normalizeAddonRequestStatus(body.Status)
	if normalized == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Status inválido. Use pending, in_progress ou completed."})
		return
	}

	var req db.AddonRequest
	var appliedExtras int
	var statusChanged bool
	err := db.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&req, "id = ?", id).Error; err != nil {
			return bookingError{http.StatusNotFound, "Solicitação não encontrada."}
		}
		statusChanged = req.Status != normalized
		req.Status = normalized
		req.UpdatedAt = time.Now()

		// Ao concluir uma solicitação de usuário extra vinculada a um salão (uma única vez), atualiza o limite do salão.
		if normalized == "completed" && req.AddonType == "extra_user" && req.AppliedAt == nil && req.SalonID != nil && *req.SalonID != "" && req.Quantity > 0 {
			if err := tx.Model(&db.Salon{}).Where("id = ?", *req.SalonID).
				UpdateColumn("extra_professionals", gorm.Expr("extra_professionals + ?", req.Quantity)).Error; err != nil {
				return err
			}
			now := time.Now()
			req.AppliedAt = &now
			appliedExtras = req.Quantity
		}
		return tx.Save(&req).Error
	})
	if err != nil {
		bookingFailure(c, err)
		return
	}

	detail := fmt.Sprintf("Status da solicitação %s (%s) alterado para %s", addonTypeLabel(req.AddonType), req.CompanyName, req.Status)
	if appliedExtras > 0 {
		detail += fmt.Sprintf(" (+%d usuário(s) extra(s) adicionados ao limite do salão)", appliedExtras)
	}
	writeAuditLog(c, "ADDON_REQUEST_STATUS_UPDATED", req.CompanyName, detail, "info")
	if statusChanged && (req.Status == "in_progress" || req.Status == "completed") {
		notifyClientOfAddonRequestStatus(req, appliedExtras)
	}

	c.JSON(http.StatusOK, gin.H{
		"request":       req,
		"appliedExtras": appliedExtras,
	})
}
