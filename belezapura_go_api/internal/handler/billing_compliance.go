package handler

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"belezapura_go_api/internal/db"
	"belezapura_go_api/internal/mailer"
	"belezapura_go_api/internal/security"
)

const cdcRefundWindow = 7 * 24 * time.Hour

// GET /api/salon/billing — resumo de assinatura, recibos, cancelamento e elegibilidade de reembolso CDC (7 dias).
func GetSalonBilling(c *gin.Context) {
	salonID := c.GetString("salonId")

	var sub db.Subscription
	if err := db.DB.Preload("Plan").Where("salon_id = ?", salonID).Order("created_at desc, id desc").First(&sub).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Assinatura não encontrada."})
		return
	}

	var payments []db.Payment
	db.DB.Where("subscription_id = ?", sub.ID).Order("created_at desc").Limit(50).Find(&payments)

	var refunds []db.RefundRequest
	db.DB.Where("salon_id = ?", salonID).Order("created_at desc").Limit(20).Find(&refunds)
	refundByPayment := make(map[string]db.RefundRequest, len(refunds))
	for _, r := range refunds {
		refundByPayment[r.PaymentID] = r
	}

	now := time.Now()
	paymentItems := make([]gin.H, 0, len(payments))
	for _, p := range payments {
		_, hasRefundReq := refundByPayment[p.ID]
		eligible := p.Status == "paid" && !hasRefundReq && now.Sub(p.CreatedAt) <= cdcRefundWindow
		paymentItems = append(paymentItems, gin.H{
			"id":             p.ID,
			"reference":      p.Reference,
			"amount":         p.Amount,
			"status":         p.Status,
			"provider":       p.Provider,
			"createdAt":      p.CreatedAt,
			"refundedAt":     p.RefundedAt,
			"refundEligible": eligible,
		})
	}

	planName := "Sem plano"
	if sub.Plan != nil {
		planName = sub.Plan.Name
	}

	effectiveStatus := sub.Status
	if (sub.Status == "ACTIVE" || sub.Status == "TRIAL") && !sub.AllowsAccess(now) {
		effectiveStatus = "EXPIRED"
	}

	c.JSON(http.StatusOK, gin.H{
		"subscription": gin.H{
			"id":                 sub.ID,
			"planId":             sub.PlanID,
			"planName":           planName,
			"price":              sub.Price,
			"status":             effectiveStatus,
			"trialEnds":          sub.TrialEnds,
			"currentPeriodEnd":   sub.CurrentPeriodEnd,
			"cancelAtPeriodEnd":  sub.CancelAtPeriodEnd,
			"canceledAt":         sub.CanceledAt,
			"cancellationReason": sub.CancellationReason,
			"paymentFailedAt":    sub.PaymentFailedAt,
			"allowsAccess":       sub.AllowsAccess(now),
		},
		"payments":       paymentItems,
		"refundRequests": refunds,
	})
}

// POST /api/salon/subscription/cancel — cancelamento em autoatendimento sem fricção e sem multas.
func CancelSalonSubscription(c *gin.Context) {
	salonID := c.GetString("salonId")
	var body struct {
		Reason string `json:"reason" binding:"max=300"`
	}
	_ = c.ShouldBindJSON(&body)

	var accessUntil *time.Time
	var salonName, ownerEmail string
	now := time.Now()

	err := db.DB.Transaction(func(tx *gorm.DB) error {
		var sub db.Subscription
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("salon_id = ?", salonID).Order("created_at desc, id desc").First(&sub).Error; err != nil {
			return bookingError{http.StatusNotFound, "Assinatura não encontrada."}
		}
		if sub.Status == "CANCELED" {
			return bookingError{http.StatusConflict, "Esta assinatura já está cancelada."}
		}

		updates := map[string]interface{}{
			"canceled_at":         &now,
			"cancellation_reason": strings.TrimSpace(body.Reason),
			"pending_plan_id":     nil,
			"requested_price":     nil,
		}
		// Se está em período pago ativo, mantém o acesso até o fim do ciclo já pago (CDC)
		if sub.Status == "ACTIVE" && sub.CurrentPeriodEnd != nil && sub.CurrentPeriodEnd.After(now) {
			updates["cancel_at_period_end"] = true
			accessUntil = sub.CurrentPeriodEnd
		} else {
			updates["status"] = "CANCELED"
			updates["cancel_at_period_end"] = false
		}

		if err := tx.Model(&sub).Updates(updates).Error; err != nil {
			return err
		}

		var salon db.Salon
		if tx.First(&salon, "id = ?", salonID).Error == nil {
			salonName = salon.Name
		}
		var owner db.User
		if tx.First(&owner, "id = ?", c.GetString("userId")).Error == nil {
			ownerEmail = owner.Email
		}
		return tx.Create(&db.AdminAuditLog{
			Action:   "SUBSCRIPTION_SELF_CANCELED",
			UserID:   ptr(c.GetString("userId")),
			Resource: sub.ID,
			Detail:   "Assinatura cancelada pelo próprio titular em autoatendimento.",
			Level:    "info",
		}).Error
	})
	if err != nil {
		bookingFailure(c, err)
		return
	}

	if ownerEmail != "" {
		mailer.SendSubscriptionCanceled(ownerEmail, salonName, accessUntil)
	}

	msg := "Assinatura cancelada com sucesso, sem multas."
	if accessUntil != nil {
		msg = fmt.Sprintf("Cancelamento registrado com sucesso. Seu acesso permanece ativo até %s e não haverá nova cobrança.", accessUntil.Format("02/01/2006"))
	}
	c.JSON(http.StatusOK, gin.H{
		"message":     msg,
		"accessUntil": accessUntil,
	})
}

// POST /api/salon/subscription/refund-request — solicitação de reembolso pelo direito de arrependimento (7 dias, CDC Art. 49).
func RequestSalonRefund(c *gin.Context) {
	salonID := c.GetString("salonId")
	userID := c.GetString("userId")
	var body struct {
		PaymentID string `json:"paymentId" binding:"required"`
		Reason    string `json:"reason" binding:"max=500"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Selecione o pagamento para solicitar o reembolso."})
		return
	}

	var created db.RefundRequest
	var salonName, ownerEmail string
	now := time.Now()

	err := db.DB.Transaction(func(tx *gorm.DB) error {
		var sub db.Subscription
		if err := tx.Where("salon_id = ?", salonID).Order("created_at desc, id desc").First(&sub).Error; err != nil {
			return bookingError{http.StatusNotFound, "Assinatura não encontrada."}
		}
		var payment db.Payment
		if err := tx.Where("id = ? AND subscription_id = ?", body.PaymentID, sub.ID).First(&payment).Error; err != nil {
			return bookingError{http.StatusNotFound, "Pagamento não encontrado para este salão."}
		}
		if payment.Status != "paid" {
			return bookingError{http.StatusConflict, "Este pagamento já foi estornado ou não está elegível."}
		}
		if now.Sub(payment.CreatedAt) > cdcRefundWindow {
			return bookingError{http.StatusBadRequest, "O prazo legal de arrependimento (7 dias corridos, Art. 49 do CDC) foi excedido para este pagamento. Em caso de dúvida, contate nosso suporte."}
		}
		var existing int64
		tx.Model(&db.RefundRequest{}).Where("payment_id = ?", payment.ID).Count(&existing)
		if existing > 0 {
			return bookingError{http.StatusConflict, "Já existe uma solicitação de reembolso registrada para este pagamento."}
		}

		protocol := fmt.Sprintf("REF-%s-%s", now.Format("20060102"), strings.ToUpper(uuid.NewString()[:8]))
		created = db.RefundRequest{
			Protocol:       protocol,
			SalonID:        salonID,
			SubscriptionID: sub.ID,
			PaymentID:      payment.ID,
			UserID:         userID,
			Amount:         payment.Amount,
			Reason:         strings.TrimSpace(body.Reason),
			Status:         "pending",
		}
		if err := tx.Create(&created).Error; err != nil {
			return err
		}

		var salon db.Salon
		if tx.First(&salon, "id = ?", salonID).Error == nil {
			salonName = salon.Name
		}
		var owner db.User
		if tx.First(&owner, "id = ?", userID).Error == nil {
			ownerEmail = owner.Email
		}
		return tx.Create(&db.AdminAuditLog{
			Action:   "REFUND_REQUESTED",
			UserID:   ptr(userID),
			Resource: created.Protocol,
			Detail:   fmt.Sprintf("Solicitação de reembolso CDC (7 dias) no valor de R$ %.2f.", payment.Amount),
			Level:    "warning",
		}).Error
	})
	if err != nil {
		bookingFailure(c, err)
		return
	}

	if ownerEmail != "" {
		mailer.SendRefundRequestReceived(ownerEmail, salonName, created.Protocol, created.Amount)
	}
	c.JSON(http.StatusCreated, gin.H{
		"message":  "Solicitação de reembolso registrada conforme o Art. 49 do CDC. Prazo de processamento: até 5 dias úteis.",
		"protocol": created.Protocol,
		"refund":   created,
	})
}

// GET /api/salon/payments/:id/receipt — retorna dados estruturados do recibo de pagamento da assinatura.
func GetPaymentReceipt(c *gin.Context) {
	salonID := c.GetString("salonId")
	paymentID := c.Param("id")

	var sub db.Subscription
	if err := db.DB.Preload("Plan").Where("salon_id = ?", salonID).Order("created_at desc, id desc").First(&sub).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Assinatura não encontrada."})
		return
	}
	var payment db.Payment
	if err := db.DB.Where("id = ? AND subscription_id = ?", paymentID, sub.ID).First(&payment).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Recibo não encontrado."})
		return
	}
	var salon db.Salon
	_ = db.DB.First(&salon, "id = ?", salonID).Error
	var settings db.SystemSettings
	_ = db.DB.First(&settings).Error

	planName := "Plano GeevheitBeauty"
	if sub.Plan != nil {
		planName = sub.Plan.Name
	}

	c.JSON(http.StatusOK, gin.H{
		"receiptNumber": fmt.Sprintf("BP-%s", strings.ToUpper(payment.ID[:8])),
		"issuedAt":      payment.CreatedAt,
		"status":        payment.Status,
		"provider":      payment.Provider,
		"reference":     payment.Reference,
		"amount":        payment.Amount,
		"currency":      "BRL",
		"planName":      planName,
		"customer": gin.H{
			"salonName": salon.Name,
			"document":  salon.Document,
		},
		"supplier": gin.H{
			"platformName": settings.PlatformName,
			"supportEmail": settings.SupportEmail,
		},
	})
}

// POST /api/public/billing/webhook — endpoint pronto para gateways (Stripe / Mercado Pago / gateway HMAC-SHA256)
// com validação criptográfica de assinatura, proteção contra replay e idempotência.
func BillingWebhookHandler(c *gin.Context) {
	secret := strings.TrimSpace(os.Getenv("BILLING_WEBHOOK_SECRET"))
	if len(secret) < 16 {
		c.AbortWithStatusJSON(http.StatusServiceUnavailable, gin.H{"error": "Webhook de cobrança não configurado."})
		return
	}

	rawBody, err := io.ReadAll(io.LimitReader(c.Request.Body, 1<<20))
	if err != nil || len(rawBody) == 0 {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Payload vazio ou inválido."})
		return
	}

	sigHeader := c.GetHeader("Stripe-Signature")
	if sigHeader == "" {
		sigHeader = c.GetHeader("X-Billing-Signature")
	}
	if !security.VerifyWebhookSignature(rawBody, sigHeader, secret, time.Now()) {
		mailer.NotifySecurityAlert("BILLING_WEBHOOK_INVALID_SIGNATURE", "Assinatura HMAC inválida recebida no webhook de cobrança.")
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Assinatura do webhook inválida."})
		return
	}

	var payload struct {
		ID                     string  `json:"id"`
		EventID                string  `json:"eventId"`
		Type                   string  `json:"type"`
		Provider               string  `json:"provider"`
		SalonID                string  `json:"salonId"`
		SubscriptionID         string  `json:"subscriptionId"`
		ExternalSubscriptionID string  `json:"externalSubscriptionId"`
		PlanID                 string  `json:"planId"`
		Reference              string  `json:"reference"`
		Amount                 float64 `json:"amount"`
	}
	if err := json.Unmarshal(rawBody, &payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JSON inválido."})
		return
	}

	eventID := strings.TrimSpace(payload.EventID)
	if eventID == "" {
		eventID = strings.TrimSpace(payload.ID)
	}
	if eventID == "" || strings.TrimSpace(payload.Type) == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Evento sem identificador ou tipo."})
		return
	}
	provider := strings.TrimSpace(payload.Provider)
	if provider == "" {
		if c.GetHeader("Stripe-Signature") != "" {
			provider = "stripe"
		} else {
			provider = "webhook"
		}
	}

	var emailTo, salonName, planName, ref string
	var amount float64
	var periodEnd time.Time
	var notifyKind string

	err = db.DB.Transaction(func(tx *gorm.DB) error {
		var already db.BillingWebhookEvent
		if tx.Where("event_id = ?", eventID).First(&already).Error == nil {
			// Evento já processado (idempotente)
			return nil
		}
		if err := tx.Create(&db.BillingWebhookEvent{
			EventID:   eventID,
			Provider:  provider,
			EventType: payload.Type,
		}).Error; err != nil {
			return err
		}

		var sub db.Subscription
		q := tx.Clauses(clause.Locking{Strength: "UPDATE"})
		switch {
		case payload.SubscriptionID != "":
			err = q.First(&sub, "id = ?", payload.SubscriptionID).Error
		case payload.ExternalSubscriptionID != "":
			err = q.First(&sub, "external_subscription_id = ?", payload.ExternalSubscriptionID).Error
		case payload.SalonID != "":
			err = q.Where("salon_id = ?", payload.SalonID).Order("created_at desc, id desc").First(&sub).Error
		default:
			return bookingError{http.StatusBadRequest, "Identificador de assinatura ou salão ausente no evento."}
		}
		if err != nil {
			return bookingError{http.StatusNotFound, "Assinatura referenciada no webhook não encontrada."}
		}

		var salon db.Salon
		_ = tx.First(&salon, "id = ?", sub.SalonID).Error
		salonName = salon.Name
		var owner db.User
		if tx.Where("salon_id = ? AND role = ?", sub.SalonID, "owner").First(&owner).Error == nil {
			emailTo = owner.Email
		}
		var plan db.Plan
		targetPlanID := sub.PlanID
		if payload.PlanID != "" {
			targetPlanID = payload.PlanID
		}
		_ = tx.First(&plan, "id = ?", targetPlanID).Error
		planName = plan.Name

		now := time.Now()
		switch payload.Type {
		case "payment.succeeded", "invoice.paid":
			ref = strings.TrimSpace(payload.Reference)
			if ref == "" {
				ref = "WH-" + eventID
			}
			amount = payload.Amount
			if amount <= 0 {
				amount = sub.Price
			}
			payment := db.Payment{
				SubscriptionID: sub.ID,
				Reference:      ref,
				Amount:         amount,
				ApprovedBy:     "webhook:" + provider,
				Status:         "paid",
				Provider:       provider,
			}
			if err := tx.Create(&payment).Error; err != nil {
				return err
			}
			start := now
			if sub.Status == "ACTIVE" && sub.CurrentPeriodEnd != nil && sub.CurrentPeriodEnd.After(start) {
				start = *sub.CurrentPeriodEnd
			}
			periodEnd = start.AddDate(0, 1, 0)
			updates := map[string]interface{}{
				"status":               "ACTIVE",
				"plan_id":              targetPlanID,
				"price":                amount,
				"current_period_end":   periodEnd,
				"trial_ends":           nil,
				"pending_plan_id":      nil,
				"requested_price":      nil,
				"payment_reference":    ref,
				"cancel_at_period_end": false,
				"canceled_at":          nil,
				"payment_failed_at":    nil,
				"renewal_notified_at":  nil,
			}
			if payload.ExternalSubscriptionID != "" {
				updates["external_subscription_id"] = payload.ExternalSubscriptionID
			}
			if err := tx.Model(&sub).Updates(updates).Error; err != nil {
				return err
			}
			notifyKind = "paid"

		case "payment.failed", "invoice.payment_failed":
			if err := tx.Model(&sub).Updates(map[string]interface{}{
				"status":            "LATE",
				"payment_failed_at": &now,
			}).Error; err != nil {
				return err
			}
			notifyKind = "failed"

		case "subscription.canceled", "customer.subscription.deleted":
			if err := tx.Model(&sub).Updates(map[string]interface{}{
				"status":               "CANCELED",
				"canceled_at":          &now,
				"cancel_at_period_end": false,
			}).Error; err != nil {
				return err
			}
			notifyKind = "canceled"

		case "charge.refunded":
			if payload.Reference != "" {
				_ = tx.Model(&db.Payment{}).Where("reference = ?", payload.Reference).Updates(map[string]interface{}{
					"status":      "refunded",
					"refunded_at": &now,
				}).Error
				var p db.Payment
				if tx.Where("reference = ?", payload.Reference).First(&p).Error == nil {
					_ = tx.Model(&db.RefundRequest{}).Where("payment_id = ?", p.ID).Updates(map[string]interface{}{
						"status":      "refunded",
						"resolved_at": &now,
					}).Error
				}
			}
		}

		return tx.Create(&db.AdminAuditLog{
			Action:   "BILLING_WEBHOOK_" + strings.ToUpper(strings.ReplaceAll(payload.Type, ".", "_")),
			Resource: sub.ID,
			Detail:   fmt.Sprintf("Evento %s (%s) processado via webhook.", payload.Type, provider),
			Level:    "info",
		}).Error
	})
	if err != nil {
		bookingFailure(c, err)
		return
	}

	if emailTo != "" {
		switch notifyKind {
		case "paid":
			mailer.SendPaymentReceipt(emailTo, salonName, planName, ref, amount, periodEnd)
		case "failed":
			mailer.SendPaymentFailed(emailTo, salonName, planName)
		case "canceled":
			mailer.SendSubscriptionCanceled(emailTo, salonName, nil)
		}
	}

	c.JSON(http.StatusOK, gin.H{"received": true, "eventId": eventID})
}
