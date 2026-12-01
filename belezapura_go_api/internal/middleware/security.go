package middleware

import (
	"fmt"
	"math"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"

	"belezapura_go_api/internal/db"
)

// RealClientIP extrai o IP real do cliente com suporte aos headers da Vercel
func RealClientIP(c *gin.Context) string {
	if ip := strings.TrimSpace(c.GetHeader("X-Vercel-Forwarded-For")); ip != "" {
		return strings.TrimSpace(strings.Split(ip, ",")[0])
	}
	if ip := strings.TrimSpace(c.GetHeader("X-Real-IP")); ip != "" {
		return ip
	}
	return c.ClientIP()
}

// SecurityHeaders adds standard web security headers (HSTS, CSP, anti-XSS, anti-sniff, clickjacking protection)
func SecurityHeaders() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("X-Content-Type-Options", "nosniff")
		c.Header("X-Frame-Options", "DENY")
		c.Header("X-XSS-Protection", "1; mode=block")
		c.Header("Referrer-Policy", "strict-origin-when-cross-origin")
		c.Header("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
		c.Header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
		c.Header("Cross-Origin-Opener-Policy", "same-origin")
		c.Header("X-Permitted-Cross-Domain-Policies", "none")
		if os.Getenv("GIN_MODE") == "release" || strings.EqualFold(c.GetHeader("X-Forwarded-Proto"), "https") || c.Request.TLS != nil {
			c.Header("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload")
		}
		c.Next()
	}
}

// NoStoreCache impede cache em proxies/navegadores para endpoints autenticados ou com dados pessoais.
func NoStoreCache() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Cache-Control", "no-store, no-cache, must-revalidate, private, max-age=0")
		c.Header("Pragma", "no-cache")
		c.Next()
	}
}

type clientRate struct {
	count     int
	resetTime time.Time
}

const maxRateLimitEntries = 10000

// RateLimiter limits requests by Client IP to prevent brute-force attacks and abuse
func RateLimiter(maxRequests int, window time.Duration) gin.HandlerFunc {
	rateLimitMap := make(map[string]*clientRate)
	var rateMutex sync.Mutex
	lastCleanup := time.Now()
	return func(c *gin.Context) {
		ip := RealClientIP(c)
		now := time.Now()

		rateMutex.Lock()
		if now.Sub(lastCleanup) >= window || len(rateLimitMap) > maxRateLimitEntries {
			for key, value := range rateLimitMap {
				if now.After(value.resetTime) {
					delete(rateLimitMap, key)
				}
			}
			// Proteção contra crescimento ilimitado em ataques distribuídos
			if len(rateLimitMap) > maxRateLimitEntries {
				rateLimitMap = make(map[string]*clientRate)
			}
			lastCleanup = now
		}
		client, exists := rateLimitMap[ip]
		if !exists || now.After(client.resetTime) {
			rateLimitMap[ip] = &clientRate{
				count:     1,
				resetTime: now.Add(window),
			}
			rateMutex.Unlock()
			c.Next()
			return
		}

		client.count++
		if client.count > maxRequests {
			retryAfter := int(math.Ceil(client.resetTime.Sub(now).Seconds()))
			if retryAfter < 1 {
				retryAfter = 1
			}
			rateMutex.Unlock()
			c.Header("Retry-After", fmt.Sprintf("%d", retryAfter))
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"error": "Muitas tentativas em pouco tempo. Por segurança, aguarde alguns instantes antes de tentar novamente.",
			})
			return
		}
		rateMutex.Unlock()
		c.Next()
	}
}

// TrialEnforcer verifies that the salon's trial/subscription is active for modifying actions,
// while always preserving access to billing regularization, cancellation, refund, security, and LGPD rights.
func TrialEnforcer() gin.HandlerFunc {
	return func(c *gin.Context) {
		salonID := c.GetString("salonId")
		role := c.GetString("role")

		// Superadmin is not restricted by salon subscription
		if role == "superadmin" || salonID == "" {
			c.Next()
			return
		}

		// Always allow read-only GET, billing/cancellation/refund, auth/security, and LGPD self-service rights
		p := c.Request.URL.Path
		if c.Request.Method == http.MethodGet ||
			p == "/api/salon/upgrade-plan" ||
			p == "/api/salon/subscription/cancel" ||
			p == "/api/salon/subscription/refund-request" ||
			p == "/api/account" ||
			p == "/api/account/export" ||
			strings.HasPrefix(p, "/api/auth/") {
			c.Next()
			return
		}

		sub, err := db.CurrentSubscription(salonID)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusServiceUnavailable, gin.H{"error": "Não foi possível validar a assinatura."})
			return
		}
		if !sub.AllowsAccess(time.Now()) {
			c.AbortWithStatusJSON(http.StatusPaymentRequired, gin.H{"error": "SUBSCRIPTION_SUSPENDED", "message": "Assinatura suspensa ou vencida. Solicite a regularização do plano.", "trialExpired": true})
			return
		}
		c.Next()
	}
}
