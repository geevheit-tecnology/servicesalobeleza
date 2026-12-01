package handler

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"belezapura_go_api/internal/middleware"
)

func TestSecurityHeadersIncludeCSPAndHSTS(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(middleware.SecurityHeaders())
	r.Use(middleware.NoStoreCache())
	r.GET("/ping", func(c *gin.Context) { c.JSON(200, gin.H{"ok": true}) })

	req := httptest.NewRequest(http.MethodGet, "/ping", nil)
	req.Header.Set("X-Forwarded-Proto", "https")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	for header, want := range map[string]string{
		"X-Content-Type-Options":            "nosniff",
		"X-Frame-Options":                   "DENY",
		"Content-Security-Policy":           "default-src 'none'; frame-ancestors 'none'",
		"Strict-Transport-Security":         "max-age=63072000; includeSubDomains; preload",
		"Cross-Origin-Opener-Policy":        "same-origin",
		"X-Permitted-Cross-Domain-Policies": "none",
	} {
		if got := w.Header().Get(header); got != want {
			t.Fatalf("header %s: got %q want %q", header, got, want)
		}
	}
	if w.Header().Get("Cache-Control") == "" {
		t.Fatal("missing Cache-Control header on NoStoreCache route")
	}
}

func TestBillingWebhookRejectsInvalidOrMissingSignature(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.POST("/api/public/billing/webhook", BillingWebhookHandler)

	// Missing secret -> 503
	t.Setenv("BILLING_WEBHOOK_SECRET", "")
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/api/public/billing/webhook", bytes.NewBufferString(`{"id":"e1","type":"payment.succeeded"}`))
	r.ServeHTTP(w, req)
	if w.Code != http.StatusServiceUnavailable {
		t.Fatalf("missing secret: got %d want 503", w.Code)
	}

	// Invalid signature -> 401
	t.Setenv("BILLING_WEBHOOK_SECRET", "whsec_valid_secret_more_than_16_chars")
	w = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/public/billing/webhook", bytes.NewBufferString(`{"id":"e1","type":"payment.succeeded"}`))
	req.Header.Set("X-Billing-Signature", "sha256=invalidsig")
	r.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("invalid signature: got %d want 401", w.Code)
	}
}

func TestNormalizeAdminRoleAllowlist(t *testing.T) {
	if normalizeAdminRole("superadmin") != "superadmin" {
		t.Fatal("superadmin should be allowed")
	}
	if normalizeAdminRole("owner") != "owner" {
		t.Fatal("owner should be allowed")
	}
	if normalizeAdminRole("root") != "" {
		t.Fatal("arbitrary role should be rejected")
	}
}

func TestPasswordResetAntiEnumerationWithoutDB(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.POST("/api/auth/password-reset/request", RequestPasswordReset)

	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/api/auth/password-reset/request", bytes.NewBufferString(`{"email":"unknown@example.com"}`))
	req.Header.Set("Content-Type", "application/json")
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 anti-enumeration response, got %d (%s)", w.Code, w.Body.String())
	}
}
