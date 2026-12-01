package security

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha1"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base32"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"errors"
	"fmt"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

func encryptionKey() ([]byte, error) {
	raw := strings.TrimSpace(os.Getenv("APP_ENCRYPTION_KEY"))
	if raw == "" {
		raw = strings.TrimSpace(os.Getenv("JWT_SECRET"))
	}
	if len(raw) < 16 {
		return nil, errors.New("chave de criptografia não configurada (APP_ENCRYPTION_KEY ou JWT_SECRET)")
	}
	sum := sha256.Sum256([]byte("belezapura-aes256gcm-v1:" + raw))
	return sum[:], nil
}

// EncryptSecret cifra dados sensíveis em repouso com AES-256-GCM.
func EncryptSecret(plaintext string) (string, error) {
	if plaintext == "" {
		return "", nil
	}
	key, err := encryptionKey()
	if err != nil {
		return "", err
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return "", err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}
	nonce := make([]byte, gcm.NonceSize())
	if _, err := rand.Read(nonce); err != nil {
		return "", err
	}
	ciphertext := gcm.Seal(nonce, nonce, []byte(plaintext), nil)
	return "v1:" + base64.StdEncoding.EncodeToString(ciphertext), nil
}

// DecryptSecret decifra dados protegidos por EncryptSecret.
func DecryptSecret(encoded string) (string, error) {
	if encoded == "" {
		return "", nil
	}
	if !strings.HasPrefix(encoded, "v1:") {
		return "", errors.New("formato de segredo cifrado inválido")
	}
	key, err := encryptionKey()
	if err != nil {
		return "", err
	}
	raw, err := base64.StdEncoding.DecodeString(strings.TrimPrefix(encoded, "v1:"))
	if err != nil {
		return "", err
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return "", err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}
	if len(raw) < gcm.NonceSize() {
		return "", errors.New("payload cifrado corrompido")
	}
	nonce, ciphertext := raw[:gcm.NonceSize()], raw[gcm.NonceSize():]
	plaintext, err := gcm.Open(nil, nonce, ciphertext, nil)
	if err != nil {
		return "", err
	}
	return string(plaintext), nil
}

// GenerateSecureToken gera um token aleatório criptograficamente seguro e retorna (rawBase64URL, sha256Hex).
func GenerateSecureToken(numBytes int) (string, string, error) {
	if numBytes < 16 {
		numBytes = 32
	}
	buf := make([]byte, numBytes)
	if _, err := rand.Read(buf); err != nil {
		return "", "", err
	}
	raw := base64.RawURLEncoding.EncodeToString(buf)
	return raw, HashToken(raw), nil
}

// HashToken retorna o hash SHA-256 em hex para armazenamento seguro de tokens de uso único.
func HashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

// GenerateTOTPSecret gera um segredo Base32 de 160 bits compatível com Google Authenticator / Authy / 1Password.
func GenerateTOTPSecret() (string, error) {
	buf := make([]byte, 20)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return base32.StdEncoding.WithPadding(base32.NoPadding).EncodeToString(buf), nil
}

// BuildOTPAuthURI gera a URI otpauth:// para exibição de QR Code em apps autenticadores.
func BuildOTPAuthURI(issuer, account, secret string) string {
	label := url.PathEscape(issuer + ":" + account)
	q := url.Values{}
	q.Set("secret", secret)
	q.Set("issuer", issuer)
	q.Set("algorithm", "SHA1")
	q.Set("digits", "6")
	q.Set("period", "30")
	return fmt.Sprintf("otpauth://totp/%s?%s", label, q.Encode())
}

func totpCodeAt(secret string, counter uint64) (string, error) {
	normalized := strings.ToUpper(strings.ReplaceAll(strings.TrimSpace(secret), " ", ""))
	key, err := base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(normalized)
	if err != nil {
		return "", err
	}
	var buf [8]byte
	binary.BigEndian.PutUint64(buf[:], counter)
	mac := hmac.New(sha1.New, key)
	_, _ = mac.Write(buf[:])
	sum := mac.Sum(nil)
	offset := sum[len(sum)-1] & 0x0f
	code := (uint32(sum[offset]&0x7f) << 24) |
		(uint32(sum[offset+1]) << 16) |
		(uint32(sum[offset+2]) << 8) |
		uint32(sum[offset+3])
	return fmt.Sprintf("%06d", code%1000000), nil
}

// GenerateTOTP gera o código TOTP de 6 dígitos para o instante informado (útil para testes e validação).
func GenerateTOTP(secret string, now time.Time) (string, error) {
	return totpCodeAt(secret, uint64(now.Unix()/30))
}

// VerifyTOTP valida um código TOTP RFC 6238 com tolerância de +/- 1 janela de 30s em tempo constante.
func VerifyTOTP(secret, code string, now time.Time) bool {
	cleanCode := strings.TrimSpace(strings.ReplaceAll(code, " ", ""))
	if len(cleanCode) != 6 {
		return false
	}
	currentStep := now.Unix() / 30
	matched := 0
	for delta := int64(-1); delta <= 1; delta++ {
		step := currentStep + delta
		if step < 0 {
			continue
		}
		expected, err := totpCodeAt(secret, uint64(step))
		if err != nil {
			return false
		}
		if subtle.ConstantTimeCompare([]byte(cleanCode), []byte(expected)) == 1 {
			matched = 1
		}
	}
	return matched == 1
}

// VerifyWebhookSignature valida assinatura HMAC-SHA256 de webhooks de cobrança.
// Aceita formato Stripe ("t=<unix>,v1=<hex>") com proteção contra replay (5 min)
// ou formato genérico ("sha256=<hex>" ou "<hex>").
func VerifyWebhookSignature(payload []byte, headerVal, secret string, now time.Time) bool {
	secret = strings.TrimSpace(secret)
	headerVal = strings.TrimSpace(headerVal)
	if len(secret) < 16 || headerVal == "" {
		return false
	}

	// Formato Stripe-Signature: t=...,v1=...
	if strings.Contains(headerVal, "t=") && strings.Contains(headerVal, "v1=") {
		var tsStr string
		var sigs []string
		for _, part := range strings.Split(headerVal, ",") {
			kv := strings.SplitN(strings.TrimSpace(part), "=", 2)
			if len(kv) != 2 {
				continue
			}
			switch kv[0] {
			case "t":
				tsStr = kv[1]
			case "v1":
				sigs = append(sigs, kv[1])
			}
		}
		ts, err := strconv.ParseInt(tsStr, 10, 64)
		if err != nil || len(sigs) == 0 {
			return false
		}
		diff := now.Unix() - ts
		if diff < -300 || diff > 300 {
			return false
		}
		mac := hmac.New(sha256.New, []byte(secret))
		_, _ = mac.Write([]byte(tsStr + "."))
		_, _ = mac.Write(payload)
		expected := hex.EncodeToString(mac.Sum(nil))
		for _, candidate := range sigs {
			if subtle.ConstantTimeCompare([]byte(strings.ToLower(candidate)), []byte(expected)) == 1 {
				return true
			}
		}
		return false
	}

	// Formato genérico HMAC-SHA256 ("sha256=<hex>" ou "<hex>")
	provided := strings.TrimPrefix(strings.ToLower(headerVal), "sha256=")
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write(payload)
	expected := hex.EncodeToString(mac.Sum(nil))
	return subtle.ConstantTimeCompare([]byte(provided), []byte(expected)) == 1
}

// MaskPhone oculta dígitos centrais/iniciais de telefones antes de registrar em logs.
func MaskPhone(phone string) string {
	digits := strings.Map(func(r rune) rune {
		if r >= '0' && r <= '9' {
			return r
		}
		return -1
	}, phone)
	if len(digits) <= 4 {
		return "****"
	}
	return "***" + digits[len(digits)-4:]
}

// MaskEmail oculta a maior parte do e-mail antes de gravar logs operacionais.
func MaskEmail(email string) string {
	parts := strings.SplitN(strings.TrimSpace(email), "@", 2)
	if len(parts) != 2 || len(parts[0]) == 0 {
		return "***"
	}
	return parts[0][:1] + "***@" + parts[1]
}
