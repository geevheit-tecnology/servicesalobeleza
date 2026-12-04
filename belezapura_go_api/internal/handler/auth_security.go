package handler

import (
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"belezapura_go_api/internal/db"
	"belezapura_go_api/internal/mailer"
	"belezapura_go_api/internal/middleware"
	"belezapura_go_api/internal/security"
)

func appBaseURL() string {
	if u := strings.TrimRight(strings.TrimSpace(os.Getenv("APP_BASE_URL")), "/"); u != "" {
		return u
	}
	return "https://servicesalobeleza.vercel.app"
}

// POST /api/auth/logout — revoga imediatamente todos os tokens JWT emitidos anteriormente para o usuário.
func Logout(c *gin.Context) {
	userID := c.GetString("userId")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Sessão inválida."})
		return
	}
	if err := db.DB.Model(&db.User{}).Where("id = ?", userID).Update("token_version", gorm.Expr("token_version + 1")).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Não foi possível encerrar a sessão."})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Sessão encerrada com segurança."})
}

// POST /api/auth/password-reset/request — solicita link seguro de recuperação de senha (resposta anti-enumeração).
func RequestPasswordReset(c *gin.Context) {
	var body struct {
		Email string `json:"email" binding:"required,email,max=160"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe um e-mail válido."})
		return
	}
	cleanEmail := strings.ToLower(strings.TrimSpace(body.Email))
	genericResp := gin.H{
		"message": "Se existir uma conta ativa para este e-mail, enviaremos as instruções de redefinição em instantes.",
	}

	if db.DB == nil {
		c.JSON(http.StatusOK, genericResp)
		return
	}

	var user db.User
	if err := db.DB.Where("LOWER(TRIM(email)) = ? AND status = ?", cleanEmail, "active").First(&user).Error; err != nil {
		c.JSON(http.StatusOK, genericResp)
		return
	}
	if user.AuthProvider != "local" {
		c.JSON(http.StatusOK, genericResp)
		return
	}

	rawToken, hashHex, err := security.GenerateSecureToken(32)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Não foi possível gerar o token de recuperação."})
		return
	}

	now := time.Now()
	resetRecord := db.PasswordResetToken{
		UserID:    user.ID,
		TokenHash: hashHex,
		ExpiresAt: now.Add(30 * time.Minute),
		RequestIP: middleware.RealClientIP(c),
	}

	if err := db.DB.Transaction(func(tx *gorm.DB) error {
		// Invalida tokens anteriores ainda não utilizados para este usuário
		_ = tx.Model(&db.PasswordResetToken{}).Where("user_id = ? AND used_at IS NULL", user.ID).Update("used_at", now).Error
		return tx.Create(&resetRecord).Error
	}); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Não foi possível processar a solicitação."})
		return
	}

	resetURL := fmt.Sprintf("%s/recuperar-senha?token=%s", appBaseURL(), rawToken)
	mailer.SendPasswordReset(user.Email, user.Name, resetURL)
	writeAuditLog(c, "PASSWORD_RESET_REQUESTED", user.ID, "Solicitação de recuperação de senha registrada.", "info")

	c.JSON(http.StatusOK, genericResp)
}

// POST /api/auth/password-reset/confirm — valida token de uso único e redefine a senha revogando sessões antigas.
func ConfirmPasswordReset(c *gin.Context) {
	var body struct {
		Token       string `json:"token" binding:"required,min=20,max=256"`
		NewPassword string `json:"newPassword" binding:"required,min=8,max=128"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Token inválido ou nova senha muito curta (mínimo 8 caracteres)."})
		return
	}

	tokenHash := security.HashToken(strings.TrimSpace(body.Token))
	now := time.Now()

	hashed, err := bcrypt.GenerateFromPassword([]byte(body.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao processar nova senha."})
		return
	}

	var targetUserID string
	err = db.DB.Transaction(func(tx *gorm.DB) error {
		var rec db.PasswordResetToken
		if err := tx.Where("token_hash = ? AND used_at IS NULL AND expires_at > ?", tokenHash, now).First(&rec).Error; err != nil {
			return bookingError{http.StatusBadRequest, "Link de recuperação inválido ou expirado. Solicite um novo link."}
		}
		if err := tx.Model(&rec).Update("used_at", now).Error; err != nil {
			return err
		}
		if err := tx.Model(&db.User{}).Where("id = ?", rec.UserID).Updates(map[string]interface{}{
			"password":      string(hashed),
			"token_version": gorm.Expr("token_version + 1"),
		}).Error; err != nil {
			return err
		}
		targetUserID = rec.UserID
		return nil
	})
	if err != nil {
		bookingFailure(c, err)
		return
	}

	writeAuditLog(c, "PASSWORD_RESET_CONFIRMED", targetUserID, "Senha redefinida via token seguro e sessões anteriores revogadas.", "info")
	c.JSON(http.StatusOK, gin.H{"message": "Senha atualizada com sucesso! Faça login com a nova senha."})
}

// POST /api/auth/change-password — altera senha da conta autenticada exigindo senha atual.
func ChangePassword(c *gin.Context) {
	var body struct {
		CurrentPassword string `json:"currentPassword" binding:"required"`
		NewPassword     string `json:"newPassword" binding:"required,min=8,max=128"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe a senha atual e uma nova senha com pelo menos 8 caracteres."})
		return
	}
	userID := c.GetString("userId")
	var user db.User
	if err := db.DB.First(&user, "id = ?", userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado."})
		return
	}
	if user.AuthProvider != "local" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "A senha desta conta é gerenciada pelo provedor externo."})
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(body.CurrentPassword)) != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Senha atual incorreta."})
		return
	}
	hashed, err := bcrypt.GenerateFromPassword([]byte(body.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao processar nova senha."})
		return
	}
	if err := db.DB.Model(&user).Updates(map[string]interface{}{
		"password":      string(hashed),
		"token_version": gorm.Expr("token_version + 1"),
	}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar senha."})
		return
	}
	salonID := ""
	if user.SalonID != nil {
		salonID = *user.SalonID
	}
	newToken, _ := middleware.GenerateToken(user.ID, salonID, user.Role, user.Name)
	writeAuditLog(c, "PASSWORD_CHANGED", user.ID, "Senha alterada pelo próprio usuário.", "info")
	c.JSON(http.StatusOK, gin.H{"message": "Senha alterada com sucesso.", "token": newToken})
}

// GET /api/auth/mfa/status — informa se o 2FA (TOTP) está ativo para a conta autenticada.
func GetMFAStatus(c *gin.Context) {
	var user db.User
	if err := db.DB.First(&user, "id = ?", c.GetString("userId")).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado."})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"mfaEnabled": user.MFAEnabled,
		"role":       user.Role,
	})
}

// POST /api/auth/mfa/setup — gera segredo TOTP (RFC 6238), cifra em repouso (AES-256-GCM) e retorna URI otpauth://.
func SetupMFA(c *gin.Context) {
	var user db.User
	if err := db.DB.First(&user, "id = ?", c.GetString("userId")).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado."})
		return
	}
	secret, err := security.GenerateTOTPSecret()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar segredo 2FA."})
		return
	}
	encrypted, err := security.EncryptSecret(secret)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao proteger segredo 2FA."})
		return
	}
	if err := db.DB.Model(&user).Updates(map[string]interface{}{
		"mfa_secret_enc": encrypted,
		"mfa_enabled":    false,
	}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao salvar configuração 2FA."})
		return
	}
	otpURI := security.BuildOTPAuthURI("GeevheitBeauty", user.Email, secret)
	c.JSON(http.StatusOK, gin.H{
		"secret":     secret,
		"otpauthUri": otpURI,
		"message":    "Adicione a chave no Google Authenticator ou Authy e confirme com o código de 6 dígitos.",
	})
}

// POST /api/auth/mfa/enable — confirma o código TOTP de 6 dígitos e ativa o 2FA na conta.
func EnableMFA(c *gin.Context) {
	var body struct {
		Code string `json:"code" binding:"required,min=6,max=10"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe o código de 6 dígitos do aplicativo autenticador."})
		return
	}
	var user db.User
	if err := db.DB.First(&user, "id = ?", c.GetString("userId")).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado."})
		return
	}
	if user.MFASecretEnc == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Inicie a configuração do 2FA antes de confirmar."})
		return
	}
	secret, err := security.DecryptSecret(user.MFASecretEnc)
	if err != nil || !security.VerifyTOTP(secret, body.Code, time.Now()) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Código 2FA inválido ou expirado. Tente novamente."})
		return
	}
	if err := db.DB.Model(&user).Update("mfa_enabled", true).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao ativar 2FA."})
		return
	}
	writeAuditLog(c, "MFA_ENABLED", user.ID, "Autenticação em duas etapas (2FA/TOTP) ativada.", "success")
	c.JSON(http.StatusOK, gin.H{"mfaEnabled": true, "message": "Autenticação em duas etapas ativada com sucesso!"})
}

// POST /api/auth/mfa/disable — desativa 2FA mediante senha atual e código TOTP válido.
func DisableMFA(c *gin.Context) {
	var body struct {
		Password string `json:"password" binding:"required"`
		Code     string `json:"code" binding:"required,min=6,max=10"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe sua senha e o código de 6 dígitos para desativar o 2FA."})
		return
	}
	var user db.User
	if err := db.DB.First(&user, "id = ?", c.GetString("userId")).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado."})
		return
	}
	if user.AuthProvider == "local" && bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(body.Password)) != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Senha incorreta."})
		return
	}
	secret, err := security.DecryptSecret(user.MFASecretEnc)
	if err != nil || !security.VerifyTOTP(secret, body.Code, time.Now()) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Código 2FA inválido."})
		return
	}
	if err := db.DB.Model(&user).Updates(map[string]interface{}{
		"mfa_enabled":    false,
		"mfa_secret_enc": "",
	}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao desativar 2FA."})
		return
	}
	writeAuditLog(c, "MFA_DISABLED", user.ID, "Autenticação em duas etapas (2FA/TOTP) desativada.", "warning")
	c.JSON(http.StatusOK, gin.H{"mfaEnabled": false, "message": "Autenticação em duas etapas desativada."})
}
