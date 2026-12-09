package handler

import (
	"errors"
	"fmt"
	"math"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"

	"belezapura_go_api/internal/db"
	"belezapura_go_api/internal/identity"
	"belezapura_go_api/internal/mailer"
	"belezapura_go_api/internal/middleware"
	"belezapura_go_api/internal/security"
)

const (
	MaxLoginAttempts     = 5
	LoginLockoutDuration = 15 * time.Minute
)

type loginFailureRecord struct {
	attempts    int
	lockedUntil time.Time
	lastAttempt time.Time
}

var (
	loginTrackerMu sync.Mutex
	loginFailures  = make(map[string]*loginFailureRecord)
	lastCleanup    = time.Now()
)

func cleanupOldAttempts(now time.Time) {
	if now.Sub(lastCleanup) < 5*time.Minute {
		return
	}
	lastCleanup = now
	for k, v := range loginFailures {
		if now.After(v.lockedUntil) && now.Sub(v.lastAttempt) > 30*time.Minute {
			delete(loginFailures, k)
		}
	}
}

func loginAttemptKeys(cleanEmail, ip string) []string {
	keys := []string{"email:" + cleanEmail}
	if ip != "" {
		keys = append(keys, "ip:"+ip)
	}
	return keys
}

func checkLoginLock(cleanEmail, ip string, now time.Time) (bool, int) {
	keys := loginAttemptKeys(cleanEmail, ip)
	if db.DB != nil {
		var records []db.LoginAttempt
		if err := db.DB.Where("attempt_key IN ?", keys).Find(&records).Error; err == nil {
			var lockedUntil time.Time
			for _, rec := range records {
				if rec.Attempts >= MaxLoginAttempts && rec.LockedUntil != nil && now.Before(*rec.LockedUntil) {
					if rec.LockedUntil.After(lockedUntil) {
						lockedUntil = *rec.LockedUntil
					}
				}
			}
			if !lockedUntil.IsZero() {
				remaining := lockedUntil.Sub(now)
				mins := int(math.Ceil(remaining.Minutes()))
				if mins < 1 {
					mins = 1
				}
				return true, mins
			}
			return false, 0
		}
	}

	loginTrackerMu.Lock()
	defer loginTrackerMu.Unlock()

	cleanupOldAttempts(now)

	var lockedUntil time.Time
	if rec, ok := loginFailures[cleanEmail]; ok && rec.attempts >= MaxLoginAttempts && now.Before(rec.lockedUntil) {
		lockedUntil = rec.lockedUntil
	} else if rec, ok := loginFailures["ip:"+ip]; ok && rec.attempts >= MaxLoginAttempts && now.Before(rec.lockedUntil) {
		lockedUntil = rec.lockedUntil
	}

	if !lockedUntil.IsZero() {
		remaining := lockedUntil.Sub(now)
		mins := int(math.Ceil(remaining.Minutes()))
		if mins < 1 {
			mins = 1
		}
		return true, mins
	}
	return false, 0
}

func recordFailedLoginAttempt(cleanEmail, ip string, now time.Time) int {
	keys := loginAttemptKeys(cleanEmail, ip)
	if db.DB != nil {
		maxAttempts := 0
		allOK := true
		lockTarget := now.Add(LoginLockoutDuration)
		expireThreshold := now.Add(-LoginLockoutDuration)

		for _, key := range keys {
			var attempts int
			err := db.DB.Raw(`
				INSERT INTO login_attempts (attempt_key, attempts, locked_until, last_attempt)
				VALUES (?, 1, NULL, ?)
				ON CONFLICT (attempt_key) DO UPDATE SET
					attempts = CASE
						WHEN (login_attempts.locked_until IS NULL OR login_attempts.locked_until <= ?)
						     AND login_attempts.last_attempt < ?
						THEN 1
						ELSE login_attempts.attempts + 1
					END,
					locked_until = CASE
						WHEN (login_attempts.locked_until IS NULL OR login_attempts.locked_until <= ?)
						     AND login_attempts.last_attempt < ?
						THEN NULL
						WHEN login_attempts.attempts + 1 >= ?
						THEN ?
						ELSE login_attempts.locked_until
					END,
					last_attempt = ?
				RETURNING attempts
			`, key, now, now, expireThreshold, now, expireThreshold, MaxLoginAttempts, lockTarget, now).Scan(&attempts).Error
			if err != nil {
				allOK = false
				break
			}
			if attempts > maxAttempts {
				maxAttempts = attempts
			}
		}

		if allOK {
			// Best-effort cleanup of stale records older than 24h
			_ = db.DB.Exec("DELETE FROM login_attempts WHERE last_attempt < ?", now.Add(-24*time.Hour)).Error
			return maxAttempts
		}
	}

	loginTrackerMu.Lock()
	defer loginTrackerMu.Unlock()

	memKeys := []string{cleanEmail}
	if ip != "" {
		memKeys = append(memKeys, "ip:"+ip)
	}

	maxAttempts := 0
	for _, key := range memKeys {
		rec, exists := loginFailures[key]
		if !exists || (now.After(rec.lockedUntil) && now.Sub(rec.lastAttempt) > LoginLockoutDuration) {
			rec = &loginFailureRecord{
				attempts:    1,
				lastAttempt: now,
			}
			loginFailures[key] = rec
		} else {
			rec.attempts++
			rec.lastAttempt = now
		}

		if rec.attempts >= MaxLoginAttempts {
			rec.lockedUntil = now.Add(LoginLockoutDuration)
		}

		if rec.attempts > maxAttempts {
			maxAttempts = rec.attempts
		}
	}

	return maxAttempts
}

// ResetLoginAttempts limpa o histórico de tentativas (ex: após login bem-sucedido ou em testes)
func ResetLoginAttempts(cleanEmail, ip string) {
	if db.DB != nil {
		_ = db.DB.Where("attempt_key IN ?", loginAttemptKeys(cleanEmail, ip)).Delete(&db.LoginAttempt{}).Error
	}

	loginTrackerMu.Lock()
	defer loginTrackerMu.Unlock()

	delete(loginFailures, cleanEmail)
	if ip != "" {
		delete(loginFailures, "ip:"+ip)
	}
}

type loginRequest struct {
	Email    string `json:"email" binding:"required,email,max=160"`
	Password string `json:"password" binding:"required,max=128"`
	MFACode  string `json:"mfaCode" binding:"omitempty,max=10"`
}

func Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe um e-mail válido e sua senha."})
		return
	}

	cleanEmail := strings.ToLower(strings.TrimSpace(req.Email))
	ip := middleware.RealClientIP(c)
	now := time.Now()

	// 1. Trava de segurança: bloqueia tentativas se atingiu o limite de 5 falhas consecutivas
	if locked, mins := checkLoginLock(cleanEmail, ip, now); locked {
		c.JSON(http.StatusTooManyRequests, gin.H{
			"error":             fmt.Sprintf("Muitas tentativas incorretas. Conta bloqueada temporariamente. Tente novamente em %d minuto(s).", mins),
			"locked":            true,
			"retryAfterMinutes": mins,
		})
		return
	}

	failLogin := func() {
		attempts := recordFailedLoginAttempt(cleanEmail, ip, time.Now())
		if attempts >= MaxLoginAttempts {
			mailer.NotifySecurityAlert("LOGIN_LOCKOUT", "Bloqueio temporário após 5 tentativas inválidas para "+security.MaskEmail(cleanEmail))
			c.JSON(http.StatusTooManyRequests, gin.H{
				"error":             "Muitas tentativas incorretas. Conta bloqueada temporariamente por 15 minutos.",
				"locked":            true,
				"retryAfterMinutes": 15,
			})
			return
		}
		remaining := MaxLoginAttempts - attempts
		c.JSON(http.StatusUnauthorized, gin.H{
			"error":             fmt.Sprintf("Credenciais inválidas. Você tem mais %d tentativa(s) antes do bloqueio temporário.", remaining),
			"remainingAttempts": remaining,
		})
	}

	var user db.User
	if db.DB == nil || db.DB.Preload("Salon").Where("email = ? OR LOWER(email) = ?", cleanEmail, cleanEmail).First(&user).Error != nil {
		failLogin()
		return
	}

	if user.Status != "active" {
		failLogin()
		return
	}

	var token string
	if user.AuthProvider == "supabase" {
		provider, err := identity.FromEnv()
		if err != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Autenticação indisponível."})
			return
		}
		external, accessToken, err := provider.SignIn(c.Request.Context(), cleanEmail, req.Password)
		if errors.Is(err, identity.ErrUnavailable) {
			c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Autenticação indisponível."})
			return
		}
		if err != nil || external.ID != user.ID || !strings.EqualFold(external.Email, user.Email) {
			failLogin()
			return
		}
		token = accessToken
	} else if user.AuthProvider != "local" || bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)) != nil {
		failLogin()
		return
	}

	// 2. Verificação opcional de 2FA/TOTP quando habilitado na conta
	if user.MFAEnabled {
		if strings.TrimSpace(req.MFACode) == "" {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error":       "Informe o código de 6 dígitos do aplicativo autenticador (2FA).",
				"mfaRequired": true,
			})
			return
		}
		secret, err := security.DecryptSecret(user.MFASecretEnc)
		if err != nil || !security.VerifyTOTP(secret, req.MFACode, time.Now()) {
			failLogin()
			return
		}
	}

	// Login bem-sucedido: limpa o contador de falhas
	ResetLoginAttempts(cleanEmail, ip)

	salonID := ""
	salonSlug := ""
	if user.SalonID != nil {
		salonID = *user.SalonID
	}
	if user.Salon != nil {
		salonSlug = user.Salon.Slug
	}

	if token == "" {
		var err error
		token, err = middleware.GenerateToken(user.ID, salonID, user.Role, user.Name)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar token."})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"token": token,
		"user": gin.H{
			"id":         user.ID,
			"name":       user.Name,
			"email":      user.Email,
			"role":       user.Role,
			"salonSlug":  salonSlug,
			"mfaEnabled": user.MFAEnabled,
		},
	})
}
