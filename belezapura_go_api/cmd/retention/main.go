package main

import (
	"log"
	"time"

	"github.com/joho/godotenv"

	"belezapura_go_api/internal/db"
)

// Rotina de retenção e expurgo LGPD (Item 19):
// - Remove tokens de recuperação expirados ou usados há mais de 7 dias
// - Remove eventos de webhook de pagamento com mais de 90 dias
// - Purga registros soft-deleted (users, salons, clients, appointments) com mais de 30 dias
func main() {
	_ = godotenv.Load()
	if err := db.Connect(); err != nil {
		log.Fatalf("Falha ao conectar ao banco: %v", err)
	}
	defer db.Close()

	now := time.Now()
	cutoff7d := now.Add(-7 * 24 * time.Hour)
	cutoff30d := now.Add(-30 * 24 * time.Hour)
	cutoff90d := now.Add(-90 * 24 * time.Hour)

	res1 := db.DB.Where("expires_at < ? OR (used_at IS NOT NULL AND used_at < ?)", cutoff7d, cutoff7d).Delete(&db.PasswordResetToken{})
	res2 := db.DB.Where("processed_at < ?", cutoff90d).Delete(&db.BillingWebhookEvent{})
	res3 := db.DB.Unscoped().Where("deleted_at IS NOT NULL AND deleted_at < ?", cutoff30d).Delete(&db.Appointment{})
	res4 := db.DB.Unscoped().Where("deleted_at IS NOT NULL AND deleted_at < ?", cutoff30d).Delete(&db.Client{})
	res5 := db.DB.Unscoped().Where("deleted_at IS NOT NULL AND deleted_at < ?", cutoff30d).Delete(&db.Salon{})
	res6 := db.DB.Unscoped().Where("deleted_at IS NOT NULL AND deleted_at < ?", cutoff30d).Delete(&db.User{})

	log.Printf("[LGPD Retention] Tokens=%d Webhooks=%d Appts=%d Clients=%d Salons=%d Users=%d removidos.",
		res1.RowsAffected, res2.RowsAffected, res3.RowsAffected, res4.RowsAffected, res5.RowsAffected, res6.RowsAffected)
}
