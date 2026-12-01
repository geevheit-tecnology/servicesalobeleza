package security

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"
	"testing"
	"time"
)

func TestEncryptDecryptRoundTrip(t *testing.T) {
	t.Setenv("APP_ENCRYPTION_KEY", "unit-test-encryption-key-at-least-32-chars")
	plain := "JBSWY3DPEHPK3PXP"
	enc, err := EncryptSecret(plain)
	if err != nil {
		t.Fatalf("EncryptSecret failed: %v", err)
	}
	if !strings.HasPrefix(enc, "v1:") || enc == plain {
		t.Fatalf("expected prefixed ciphertext, got %q", enc)
	}
	dec, err := DecryptSecret(enc)
	if err != nil {
		t.Fatalf("DecryptSecret failed: %v", err)
	}
	if dec != plain {
		t.Fatalf("got %q want %q", dec, plain)
	}
	if _, err := DecryptSecret("v1:invalid-base64!!!"); err == nil {
		t.Fatal("expected error for corrupted ciphertext")
	}
}

func TestTOTPGenerationAndVerification(t *testing.T) {
	secret, err := GenerateTOTPSecret()
	if err != nil {
		t.Fatalf("GenerateTOTPSecret failed: %v", err)
	}
	now := time.Unix(1730000000, 0)
	code, err := GenerateTOTP(secret, now)
	if err != nil {
		t.Fatalf("GenerateTOTP failed: %v", err)
	}
	if len(code) != 6 {
		t.Fatalf("expected 6-digit code, got %q", code)
	}
	if !VerifyTOTP(secret, code, now) {
		t.Fatal("valid TOTP code rejected")
	}
	if !VerifyTOTP(secret, code, now.Add(25*time.Second)) {
		t.Fatal("TOTP code within +/- 1 window rejected")
	}
	if VerifyTOTP(secret, code, now.Add(5*time.Minute)) {
		t.Fatal("expired TOTP code accepted")
	}
	if VerifyTOTP(secret, "000000", now) && code != "000000" {
		t.Fatal("invalid TOTP code accepted")
	}
	uri := BuildOTPAuthURI("BelezaPura", "admin@example.com", secret)
	if !strings.HasPrefix(uri, "otpauth://totp/") || !strings.Contains(uri, "secret="+secret) {
		t.Fatalf("unexpected otpauth URI: %q", uri)
	}
}

func TestVerifyWebhookSignature(t *testing.T) {
	secret := "whsec_test_secret_at_least_16_chars"
	payload := []byte(`{"id":"evt_1","type":"payment.succeeded"}`)
	now := time.Unix(1730000100, 0)

	// Generic HMAC
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(payload)
	sig := "sha256=" + hex.EncodeToString(mac.Sum(nil))
	if !VerifyWebhookSignature(payload, sig, secret, now) {
		t.Fatal("valid generic HMAC rejected")
	}
	if VerifyWebhookSignature(payload, "sha256=deadbeef", secret, now) {
		t.Fatal("invalid generic HMAC accepted")
	}

	// Stripe-Signature format with replay protection
	ts := fmt.Sprintf("%d", now.Unix())
	smac := hmac.New(sha256.New, []byte(secret))
	smac.Write([]byte(ts + "."))
	smac.Write(payload)
	stripeHeader := fmt.Sprintf("t=%s,v1=%s", ts, hex.EncodeToString(smac.Sum(nil)))
	if !VerifyWebhookSignature(payload, stripeHeader, secret, now) {
		t.Fatal("valid Stripe signature rejected")
	}
	if VerifyWebhookSignature(payload, stripeHeader, secret, now.Add(10*time.Minute)) {
		t.Fatal("replayed Stripe signature (>5min old) accepted")
	}
	if VerifyWebhookSignature(payload, stripeHeader, "short", now) {
		t.Fatal("short secret accepted")
	}
}

func TestMaskingAndSecureTokens(t *testing.T) {
	if got := MaskPhone("5511987654321"); got != "***4321" {
		t.Fatalf("MaskPhone got %q want ***4321", got)
	}
	if got := MaskPhone("1234"); got != "****" {
		t.Fatalf("MaskPhone short got %q want ****", got)
	}
	if got := MaskEmail("maria.silva@salao.com.br"); got != "m***@salao.com.br" {
		t.Fatalf("MaskEmail got %q want m***@salao.com.br", got)
	}
	raw, hash, err := GenerateSecureToken(32)
	if err != nil || len(raw) < 32 || len(hash) != 64 || HashToken(raw) != hash {
		t.Fatalf("unexpected token output: raw=%d hash=%d err=%v", len(raw), len(hash), err)
	}
}
