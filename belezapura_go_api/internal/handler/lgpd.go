package handler

import (
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"belezapura_go_api/internal/db"
	"belezapura_go_api/internal/mailer"
	"belezapura_go_api/internal/middleware"
)

// GET /api/salon/payments/:id/receipt — emite recibo estruturado de um pagamento pertencente ao salão autenticado.
func GetSalonPaymentReceipt(c *gin.Context) {
	salonID := c.GetString("salonId")
	paymentID := c.Param("id")

	var sub db.Subscription
	if err := db.DB.Preload("Plan").Where("salon_id = ?", salonID).Order("created_at desc, id desc").First(&sub).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Assinatura não encontrada."})
		return
	}

	var pay db.Payment
	if err := db.DB.Where("id = ? AND subscription_id = ?", paymentID, sub.ID).First(&pay).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Recibo não encontrado para este salão."})
		return
	}

	var salon db.Salon
	_ = db.DB.First(&salon, "id = ?", salonID).Error

	planName := "Plano GeevheitBeauty"
	if sub.Plan != nil && sub.Plan.Name != "" {
		planName = sub.Plan.Name
	}

	c.JSON(http.StatusOK, gin.H{
		"receiptNumber":  "REC-" + strings.ToUpper(pay.ID[:8]),
		"issuedAt":       pay.CreatedAt,
		"paymentId":      pay.ID,
		"reference":      pay.Reference,
		"status":         pay.Status,
		"provider":       pay.Provider,
		"amount":         pay.Amount,
		"currency":       "BRL",
		"planName":       planName,
		"salonName":      salon.Name,
		"salonDocument":  salon.Document,
		"periodEnd":      sub.CurrentPeriodEnd,
		"refundedAt":     pay.RefundedAt,
		"providerName":   "[RAZÃO SOCIAL]",
		"providerCnpj":   "[CNPJ]",
		"providerEmail":  "[E-MAIL]",
		"cdcNotice":      "Direito de arrependimento garantido em até 7 dias corridos da contratação (Art. 49 do CDC).",
	})
}

// GET /api/superadmin/refunds — lista solicitações de reembolso CDC para gestão do SuperAdmin.
func GetRefundRequests(c *gin.Context) {
	var refunds []db.RefundRequest
	if err := db.DB.Order("created_at desc").Limit(200).Find(&refunds).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao carregar solicitações de reembolso."})
		return
	}
	c.JSON(http.StatusOK, refunds)
}

// POST /api/public/consent — registra preferências de consentimento (cookies/termos) de forma enxuta e auditável.
func RecordConsent(c *gin.Context) {
	var body struct {
		ConsentType string                 `json:"consentType" binding:"required,max=60"`
		Version     string                 `json:"version" binding:"required,max=40"`
		Granted     bool                   `json:"granted"`
		Metadata    map[string]interface{} `json:"metadata"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados de consentimento inválidos."})
		return
	}
	allowed := map[string]bool{
		"cookies":           true,
		"terms":             true,
		"privacy":           true,
		"terms_and_privacy": true,
		"marketing":         true,
	}
	if !allowed[body.ConsentType] {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Tipo de consentimento não suportado."})
		return
	}

	metaBytes, _ := json.Marshal(body.Metadata)
	if len(metaBytes) == 0 || string(metaBytes) == "null" {
		metaBytes = []byte("{}")
	}
	ua := c.GetHeader("User-Agent")
	if len(ua) > 300 {
		ua = ua[:300]
	}

	rec := db.ConsentRecord{
		ConsentType: body.ConsentType,
		Version:     body.Version,
		Granted:     body.Granted,
		Metadata:    string(metaBytes),
		IPAddress:   middleware.RealClientIP(c),
		UserAgent:   ua,
	}
	if db.DB != nil {
		_ = db.DB.Create(&rec).Error
	}
	c.JSON(http.StatusCreated, gin.H{"recorded": true, "id": rec.ID})
}

// GET /api/account/export — portabilidade e acesso aos dados pessoais (Art. 18, II e V da LGPD).
func ExportAccountData(c *gin.Context) {
	userID := c.GetString("userId")
	salonID := c.GetString("salonId")

	var user db.User
	if err := db.DB.First(&user, "id = ?", userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado."})
		return
	}

	var consents []db.ConsentRecord
	_ = db.DB.Where("user_id = ?", userID).Order("created_at desc").Find(&consents).Error

	exportPayload := gin.H{
		"exportedAt": time.Now().UTC().Format(time.RFC3339),
		"lgpdBasis":  "Art. 18, II e V da Lei nº 13.709/2018 (LGPD)",
		"user": gin.H{
			"id":              user.ID,
			"name":            user.Name,
			"email":           user.Email,
			"role":            user.Role,
			"status":          user.Status,
			"mfaEnabled":      user.MFAEnabled,
			"termsAcceptedAt": user.TermsAcceptedAt,
			"termsVersion":    user.TermsVersion,
			"privacyVersion":  user.PrivacyVersion,
			"createdAt":       user.CreatedAt,
		},
		"consents": consents,
	}

	if salonID != "" {
		var salon db.Salon
		_ = db.DB.First(&salon, "id = ?", salonID).Error

		var clients []db.Client
		_ = db.DB.Where("salon_id = ?", salonID).Find(&clients).Error

		var pros []db.Professional
		_ = db.DB.Where("salon_id = ?", salonID).Find(&pros).Error

		var services []db.Service
		_ = db.DB.Where("salon_id = ?", salonID).Find(&services).Error

		var appts []db.Appointment
		_ = db.DB.Where("salon_id = ?", salonID).Find(&appts).Error

		var products []db.Product
		_ = db.DB.Where("salon_id = ?", salonID).Find(&products).Error

		var subs []db.Subscription
		_ = db.DB.Where("salon_id = ?", salonID).Find(&subs).Error

		subIDs := make([]string, 0, len(subs))
		for _, s := range subs {
			subIDs = append(subIDs, s.ID)
		}
		var payments []db.Payment
		if len(subIDs) > 0 {
			_ = db.DB.Where("subscription_id IN ?", subIDs).Find(&payments).Error
		}
		var refunds []db.RefundRequest
		_ = db.DB.Where("salon_id = ?", salonID).Find(&refunds).Error

		exportPayload["salon"] = salon
		exportPayload["clients"] = clients
		exportPayload["professionals"] = pros
		exportPayload["services"] = services
		exportPayload["appointments"] = appts
		exportPayload["products"] = products
		exportPayload["subscriptions"] = subs
		exportPayload["payments"] = payments
		exportPayload["refundRequests"] = refunds
	}

	writeAuditLog(c, "LGPD_DATA_EXPORTED", userID, "Titular exportou cópia completa dos seus dados (portabilidade LGPD).", "info")
	c.Header("Content-Disposition", `attachment; filename="belezapura-meus-dados.json"`)
	c.JSON(http.StatusOK, exportPayload)
}

// DELETE /api/account — exclusão real de conta e dados operacionais por autoatendimento (Art. 18, VI da LGPD).
func DeleteAccountData(c *gin.Context) {
	userID := c.GetString("userId")
	salonID := c.GetString("salonId")
	role := c.GetString("role")

	if role == "superadmin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Contas superadmin devem ser gerenciadas por outro administrador para evitar perda de controle da plataforma."})
		return
	}

	var body struct {
		Password string `json:"password" binding:"required"`
		Confirm  string `json:"confirm" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe sua senha atual e digite EXCLUIR para confirmar a exclusão permanente."})
		return
	}
	if strings.ToUpper(strings.TrimSpace(body.Confirm)) != "EXCLUIR" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Digite EXCLUIR em letras maiúsculas para confirmar a exclusão permanente."})
		return
	}

	var user db.User
	if err := db.DB.First(&user, "id = ?", userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado."})
		return
	}
	if user.AuthProvider == "local" && bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(body.Password)) != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Senha incorreta. A exclusão foi cancelada."})
		return
	}

	userEmail := user.Email
	userName := user.Name

	err := db.DB.Transaction(func(tx *gorm.DB) error {
		now := time.Now()
		// Remove tokens de redefinição e registros de consentimento
		_ = tx.Unscoped().Where("user_id = ?", user.ID).Delete(&db.PasswordResetToken{}).Error

		if salonID != "" {
			// Cancela assinaturas ativas e remove dados operacionais do salão (remoção real)
			_ = tx.Model(&db.Subscription{}).Where("salon_id = ?", salonID).Updates(map[string]interface{}{
				"status":      "CANCELED",
				"canceled_at": &now,
			}).Error
			if err := tx.Unscoped().Where("salon_id = ?", salonID).Delete(&db.Appointment{}).Error; err != nil {
				return err
			}
			if err := tx.Unscoped().Where("salon_id = ?", salonID).Delete(&db.Client{}).Error; err != nil {
				return err
			}
			if err := tx.Unscoped().Where("salon_id = ?", salonID).Delete(&db.Professional{}).Error; err != nil {
				return err
			}
			if err := tx.Unscoped().Where("salon_id = ?", salonID).Delete(&db.Service{}).Error; err != nil {
				return err
			}
			if err := tx.Unscoped().Where("salon_id = ?", salonID).Delete(&db.Product{}).Error; err != nil {
				return err
			}
			_ = tx.Exec("DELETE FROM whatsapp_usages WHERE salon_id = ?", salonID).Error
			_ = tx.Unscoped().Where("salon_id = ?", salonID).Delete(&db.ConsentRecord{}).Error
			_ = tx.Unscoped().Where("salon_id = ?", salonID).Delete(&db.User{}).Error
			_ = tx.Unscoped().Where("id = ?", salonID).Delete(&db.Salon{}).Error
		} else {
			_ = tx.Unscoped().Where("user_id = ?", user.ID).Delete(&db.ConsentRecord{}).Error
			if err := tx.Unscoped().Delete(&user).Error; err != nil {
				return err
			}
		}

		// Registro anonimizado de auditoria (sem PII) para comprovação de atendimento à solicitação LGPD
		return tx.Create(&db.AdminAuditLog{
			Action:   "ACCOUNT_DELETED_LGPD",
			Resource: "anonymized",
			Detail:   "Exclusão definitiva de conta e dados operacionais concluída via autoatendimento LGPD.",
			Level:    "warning",
		}).Error
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Não foi possível concluir a exclusão da conta. Tente novamente ou contate o DPO."})
		return
	}

	if userEmail != "" {
		mailer.SendAccountDeleted(userEmail, userName)
	}

	c.JSON(http.StatusOK, gin.H{
		"deleted": true,
		"message": "Sua conta e os dados do seu salão foram excluídos permanentemente.",
	})
}
