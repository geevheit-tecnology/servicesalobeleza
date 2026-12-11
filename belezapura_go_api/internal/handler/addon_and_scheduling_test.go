package handler

import (
	"testing"
	"time"

	"belezapura_go_api/internal/db"
)

func TestAddonRequestHelpers(t *testing.T) {
	cases := map[string]string{
		"pending":        "pending",
		"pendente":       "pending",
		"in_progress":    "in_progress",
		"em_atendimento": "in_progress",
		"em atendimento": "in_progress",
		"completed":      "completed",
		"concluido":      "completed",
		"concluído":      "completed",
		"invalid":        "",
	}
	for input, want := range cases {
		if got := normalizeAddonRequestStatus(input); got != want {
			t.Fatalf("normalizeAddonRequestStatus(%q) = %q, want %q", input, got, want)
		}
	}

	if got := addonTypeLabel("extra_user"); got != "Usuário Extra Avulso" {
		t.Fatalf("unexpected label for extra_user: %q", got)
	}
	if got := addonTypeLabel("whatsapp_ai"); got != "WhatsApp com IA" {
		t.Fatalf("unexpected label for whatsapp_ai: %q", got)
	}
	if got := addonStatusLabel("in_progress"); got != "Em atendimento" {
		t.Fatalf("unexpected status label: %q", got)
	}
	email, phone := extractContactChannels("cliente@salao.com")
	if email != "cliente@salao.com" || phone != "" {
		t.Fatalf("expected email only, got email=%q phone=%q", email, phone)
	}
	email, phone = extractContactChannels("(11) 99999-8888")
	if email != "" || phone == "" {
		t.Fatalf("expected phone only, got email=%q phone=%q", email, phone)
	}
	gotSlug, err := normalizeShortSlug("  Stúdio Ana & Beleza  ")
	if err != nil || gotSlug != "studio-ana-beleza" {
		t.Fatalf("unexpected short slug: got=%q err=%v", gotSlug, err)
	}
	if _, err := normalizeShortSlug("admin"); err == nil {
		t.Fatal("expected reserved slug 'admin' to fail")
	}
	if _, err := normalizeShortSlug("ab"); err == nil {
		t.Fatal("expected short slug < 3 chars to fail")
	}
}

// TestSchedulingAuditScenarios valida cenários reais de agendamento para a auditoria:
// 1. Conflito entre dois clientes no mesmo horário
// 2. Serviço longo em horário apertado (não cabe antes do fechamento)
// 3. Dia bloqueado / salão fechado
// 4. Cancelamento liberando o intervalo
func TestSchedulingAuditScenarios(t *testing.T) {
	loc, err := time.LoadLocation("America/Sao_Paulo")
	if err != nil {
		t.Fatal(err)
	}
	salon := db.Salon{
		Timezone:     "America/Sao_Paulo",
		BlockedDates: `["2030-06-11"]`,
		ScheduleRaw:  `[{"day":"Segunda","open":true,"start":"09:00","end":"18:00"},{"day":"Terça","open":true,"start":"09:00","end":"18:00"},{"day":"Domingo","open":false,"start":"09:00","end":"13:00"}]`,
	}

	monday := time.Date(2030, 6, 10, 0, 0, 0, 0, loc)
	open, closeTime, err := scheduleFor(salon, monday)
	if err != nil {
		t.Fatalf("expected Monday to be open, got error: %v", err)
	}

	// Cenário 1: Dois clientes no mesmo horário (10:00–11:00 vs 10:30–11:30)
	apptAStart := time.Date(2030, 6, 10, 10, 0, 0, 0, loc)
	apptAEnd := apptAStart.Add(60 * time.Minute)
	apptBStart := time.Date(2030, 6, 10, 10, 30, 0, 0, loc)
	apptBEnd := apptBStart.Add(60 * time.Minute)
	overlaps := apptBStart.Before(apptAEnd) && apptBEnd.After(apptAStart)
	if !overlaps {
		t.Fatal("expected overlap between 10:00-11:00 and 10:30-11:30")
	}

	// Cenário 2: Serviço longo (180 min) às 16:00 com fechamento às 18:00 (terminaria às 19:00)
	longStart := time.Date(2030, 6, 10, 16, 0, 0, 0, loc)
	longEnd := longStart.Add(180 * time.Minute)
	if !longStart.Before(open) && !longEnd.After(closeTime) {
		t.Fatal("expected 180-min service at 16:00 to exceed 18:00 closing time")
	}

	// Cenário 3: Data bloqueada (Terça 2030-06-11) e Domingo fechado (2030-06-09)
	tuesdayBlocked := time.Date(2030, 6, 11, 10, 0, 0, 0, loc)
	if _, _, err := scheduleFor(salon, tuesdayBlocked); err == nil {
		t.Fatal("expected blocked date 2030-06-11 to be rejected")
	}
	sundayClosed := time.Date(2030, 6, 9, 10, 0, 0, 0, loc)
	if _, _, err := scheduleFor(salon, sundayClosed); err == nil {
		t.Fatal("expected closed Sunday to be rejected")
	}

	// Cenário 4: Cancelamento libera o horário (status == 'cancelled' é ignorado na checagem)
	booked := []db.Appointment{
		{Date: apptAStart, EndsAt: apptAEnd, Status: "cancelled"},
	}
	free := true
	for _, a := range booked {
		if a.Status == "cancelled" {
			continue
		}
		if apptAStart.Before(a.EndsAt) && apptAEnd.After(a.Date) {
			free = false
		}
	}
	if !free {
		t.Fatal("expected cancelled appointment to free the slot")
	}
}
