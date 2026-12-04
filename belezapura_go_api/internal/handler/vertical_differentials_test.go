package handler

import (
	"strings"
	"testing"
)

func TestFallbackParseInstagram(t *testing.T) {
	priceList := "Corte Feminino - R$ 80,00 (60 min)\nAlongamento em Gel: R$ 180\nLinha invalida"
	res := fallbackParseInstagram("Studio Teste", "@studioteste", "Especialista em cílios e estética", priceList)

	if len(res.Services) != 2 {
		t.Fatalf("expected 2 services, got %d", len(res.Services))
	}
	if res.Services[0].Name != "Corte Feminino" || res.Services[0].Price != 80 || res.Services[0].Duration != 60 {
		t.Fatalf("unexpected first service: %+v", res.Services[0])
	}
	if res.Services[1].Name != "Alongamento em Gel" || res.Services[1].Price != 180 {
		t.Fatalf("unexpected second service: %+v", res.Services[1])
	}
	if res.SuggestedColor != "#9B7EA8" {
		t.Fatalf("expected #9B7EA8 for cilios bio, got %s", res.SuggestedColor)
	}
}

func TestRenderReturnMessage(t *testing.T) {
	msg := renderReturnMessage(defaultReturnRadarTemplate, "Ana", "Studio Bela", "https://example.com/s/bela", 35)
	for _, want := range []string{"Ana", "Studio Bela", "35", "https://example.com/s/bela"} {
		if !strings.Contains(msg, want) {
			t.Fatalf("expected message to contain %q, got %q", want, msg)
		}
	}
}

func TestRandomFlashTokenUniqueness(t *testing.T) {
	a := randomFlashToken()
	b := randomFlashToken()
	if len(a) != 24 || a == b {
		t.Fatalf("unexpected flash tokens: %q vs %q", a, b)
	}
}
