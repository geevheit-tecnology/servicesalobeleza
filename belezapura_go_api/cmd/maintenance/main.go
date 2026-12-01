package main

import (
	"context"
	"flag"
	"log"
	"time"

	"github.com/joho/godotenv"

	"belezapura_go_api/internal/db"
	"belezapura_go_api/internal/mailer"
)

// Rotina periódica de manutenção (cron/systemd):
// 1. Limpeza de retenção LGPD (tokens expirados e registros soft-deleted após 30 dias).
// 2. Envio de lembretes de renovação de assinatura (até 5 dias antes do vencimento).
func main() {
	dryRun := flag.Bool("dry-run", false, "Apenas simula sem modificar dados ou enviar e-mails")
	flag.Parse()

	_ = godotenv.Load()
	if err := db.Connect(); err != nil {
		log.Fatalf("[maintenance] Falha ao conectar ao banco: %v", err)
	}
	defer db.Close()

	now := time.Now()
	log.Printf("[maintenance] Iniciando rotina (dry-run=%v)", *dryRun)

	// 1. Expurgo de tokens de redefinição de senha expirados há mais de 7 dias
	tokenCutoff := now.Add(-7 * 24 * time.Hour)
	var expiredTokens int64
	db.DB.Model(&db.PasswordResetToken{}).Where("expires_at < ? OR used_at < ?", tokenCutoff, tokenCutoff).Count(&expiredTokens)
	if !*dryRun && expiredTokens > 0 {
		db.DB.Unscoped().Where("expires_at < ? OR used_at < ?", tokenCutoff, tokenCutoff).Delete(&db.PasswordResetToken{})
	}
	log.Printf("[maintenance] Tokens de recuperação expirados elegíveis para expurgo: %d", expiredTokens)

	// 2. Expurgo definitivo de registros marcados para exclusão (soft-deleted) há mais de 30 dias (política de retenção)
	softDeleteCutoff := now.Add(-30 * 24 * time.Hour)
	var softDeletedClients int64
	db.DB.Unscoped().Model(&db.Client{}).Where("deleted_at IS NOT NULL AND deleted_at < ?", softDeleteCutoff).Count(&softDeletedClients)
	if !*dryRun && softDeletedClients > 0 {
		db.DB.Unscoped().Where("deleted_at IS NOT NULL AND deleted_at < ?", softDeleteCutoff).Delete(&db.Client{})
	}
	log.Printf("[maintenance] Clientes soft-deleted >30d elegíveis para remoção física: %d", softDeletedClients)

	// 3. Avisos prévios de renovação (assinaturas ACTIVE vencendo nos próximos 5 dias)
	windowEnd := now.Add(5 * 24 * time.Hour)
	var subs []db.Subscription
	db.DB.Preload("Salon").Preload("Plan").
		Where("status = ? AND cancel_at_period_end = false AND current_period_end IS NOT NULL AND current_period_end > ? AND current_period_end <= ? AND (renewal_notified_at IS NULL OR renewal_notified_at < ?)",
			"ACTIVE", now, windowEnd, now.Add(-20*24*time.Hour)).
		Find(&subs)

	sent := 0
	for _, s := range subs {
		var owner db.User
		if db.DB.Where("salon_id = ? AND role = ? AND status = ?", s.SalonID, "owner", "active").First(&owner).Error != nil || owner.Email == "" {
			continue
		}
		if s.CurrentPeriodEnd == nil {
			continue
		}
		planName := "BelezaPura"
		if s.Plan != nil && s.Plan.Name != "" {
			planName = s.Plan.Name
		}
		if *dryRun {
			sent++
			continue
		}
		ctx, cancel := context.WithTimeout(context.Background(), 12*time.Second)
		err := mailer.SendRenewalReminder(ctx, owner.Email, s.Salon.Name, planName, s.Price, *s.CurrentPeriodEnd)
		cancel()
		if err == nil {
			t := time.Now()
			_ = db.DB.Model(&db.Subscription{}).Where("id = ?", s.ID).Update("renewal_notified_at", &t).Error
			sent++
		}
	}
	log.Printf("[maintenance] Avisos de renovação processados: %d de %d elegíveis", sent, len(subs))
}
