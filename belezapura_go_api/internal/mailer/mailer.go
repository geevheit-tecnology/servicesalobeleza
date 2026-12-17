package mailer

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"net/smtp"
	"os"
	"strings"
	"time"

	"belezapura_go_api/internal/security"
)

var httpClient = &http.Client{Timeout: 10 * time.Second}

type Email struct {
	To      string
	Subject string
	Text    string
	HTML    string
}

// Send envia e-mail transacional via Resend (RESEND_API_KEY) ou SMTP (SMTP_HOST).
// Nunca grava tokens, senhas ou conteúdo sensível nos logs.
func Send(ctx context.Context, msg Email) error {
	to := strings.TrimSpace(msg.To)
	if to == "" {
		return nil
	}
	from := strings.TrimSpace(os.Getenv("MAIL_FROM"))
	if from == "" {
		from = "LotusControl <nao-responda@lotuscontrol.com.br>"
	}

	if apiKey := strings.TrimSpace(os.Getenv("RESEND_API_KEY")); apiKey != "" {
		payload := map[string]interface{}{
			"from":    from,
			"to":      []string{to},
			"subject": msg.Subject,
			"text":    msg.Text,
		}
		if msg.HTML != "" {
			payload["html"] = msg.HTML
		}
		body, _ := json.Marshal(payload)
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.resend.com/emails", bytes.NewReader(body))
		if err != nil {
			return err
		}
		req.Header.Set("Authorization", "Bearer "+apiKey)
		req.Header.Set("Content-Type", "application/json")
		resp, err := httpClient.Do(req)
		if err != nil {
			log.Printf("[Mailer] Falha de rede ao enviar e-mail para %s", security.MaskEmail(to))
			return err
		}
		defer resp.Body.Close()
		if resp.StatusCode >= 400 {
			log.Printf("[Mailer] Provedor de e-mail retornou status %d para %s", resp.StatusCode, security.MaskEmail(to))
			return fmt.Errorf("resend status %d", resp.StatusCode)
		}
		log.Printf("[Mailer] E-mail '%s' enviado para %s", msg.Subject, security.MaskEmail(to))
		return nil
	}

	if smtpHost := strings.TrimSpace(os.Getenv("SMTP_HOST")); smtpHost != "" {
		smtpPort := strings.TrimSpace(os.Getenv("SMTP_PORT"))
		if smtpPort == "" {
			smtpPort = "587"
		}
		smtpUser := strings.TrimSpace(os.Getenv("SMTP_USER"))
		smtpPass := os.Getenv("SMTP_PASS")
		var auth smtp.Auth
		if smtpUser != "" {
			auth = smtp.PlainAuth("", smtpUser, smtpPass, smtpHost)
		}
		raw := fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n%s",
			from, to, msg.Subject, msg.Text)
		if err := smtp.SendMail(smtpHost+":"+smtpPort, auth, from, []string{to}, []byte(raw)); err != nil {
			log.Printf("[Mailer] Erro SMTP ao enviar '%s' para %s", msg.Subject, security.MaskEmail(to))
			return err
		}
		log.Printf("[Mailer] E-mail SMTP '%s' enviado para %s", msg.Subject, security.MaskEmail(to))
		return nil
	}

	log.Printf("[Mailer] Provedor não configurado (configure RESEND_API_KEY ou SMTP_HOST). E-mail '%s' para %s não disparado.", msg.Subject, security.MaskEmail(to))
	return nil
}

func SendAsync(msg Email) {
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 12*time.Second)
		defer cancel()
		_ = Send(ctx, msg)
	}()
}

func SendPasswordReset(to, name, resetURL string) {
	SendAsync(Email{
		To:      to,
		Subject: "Recuperação de senha — LotusControl",
		Text: fmt.Sprintf(
			"Olá, %s!\n\nRecebemos uma solicitação para redefinir a senha da sua conta LotusControl.\n\n"+
				"Use o link abaixo (válido por 30 minutos e de uso único):\n%s\n\n"+
				"Se você não solicitou esta alteração, ignore este e-mail. Sua senha permanece protegida.\n\n"+
				"Equipe LotusControl",
			name, resetURL,
		),
	})
}

func SendPaymentReceipt(to, salonName, planName, reference string, amount float64, periodEnd time.Time) {
	SendAsync(Email{
		To:      to,
		Subject: fmt.Sprintf("Recibo de assinatura LotusControl — Plano %s", planName),
		Text: fmt.Sprintf(
			"Olá, %s!\n\nConfirmamos o recebimento do pagamento da sua assinatura LotusControl.\n\n"+
				"Plano: %s\nValor pago: R$ %.2f\nReferência: %s\nAcesso válido até: %s\n\n"+
				"Você pode consultar este recibo ou gerenciar/cancelar sua assinatura a qualquer momento em Configurações > Assinatura no painel.\n"+
				"Direito de arrependimento (CDC Art. 49): até 7 dias corridos da contratação.\n\nEquipe LotusControl",
			salonName, planName, amount, reference, periodEnd.Format("02/01/2006"),
		),
	})
}

func SendRenewalReminder(ctx context.Context, to, salonName, planName string, amount float64, periodEnd time.Time) error {
	return Send(ctx, Email{
		To:      to,
		Subject: fmt.Sprintf("Aviso de renovação em breve — Plano %s", planName),
		Text: fmt.Sprintf(
			"Olá, %s!\n\nSua assinatura do plano %s (R$ %.2f/mês) vence em %s.\n\n"+
				"Para manter o agendamento online ativo sem interrupções, acesse seu painel para renovar. Caso não deseje continuar, você pode cancelar com 1 clique no painel sem multas.\n\nEquipe LotusControl",
			salonName, planName, amount, periodEnd.Format("02/01/2006"),
		),
	})
}

func SendPaymentFailed(to, salonName, planName string) {
	SendAsync(Email{
		To:      to,
		Subject: "Atenção: falha no pagamento da assinatura LotusControl",
		Text: fmt.Sprintf(
			"Olá, %s!\n\nNão foi possível confirmar o pagamento da sua assinatura do plano %s.\n\n"+
				"Acesse seu painel em Configurações > Assinatura para regularizar o pagamento e evitar a suspensão temporária dos agendamentos.\n\nEquipe LotusControl",
			salonName, planName,
		),
	})
}

func SendSubscriptionCanceled(to, salonName string, accessUntil *time.Time) {
	until := "imediatamente"
	if accessUntil != nil {
		until = "até " + accessUntil.Format("02/01/2006")
	}
	SendAsync(Email{
		To:      to,
		Subject: "Confirmação de cancelamento da assinatura — LotusControl",
		Text: fmt.Sprintf(
			"Olá, %s!\n\nConfirmamos o cancelamento da sua assinatura LotusControl sem multas.\n"+
				"Seu acesso permanecerá disponível %s.\n"+
				"Você pode exportar seus dados a qualquer momento em Configurações > Privacidade e Dados (LGPD).\n\nEquipe LotusControl",
			salonName, until,
		),
	})
}

func SendRefundRequestReceived(to, salonName, protocol string, amount float64) {
	SendAsync(Email{
		To:      to,
		Subject: fmt.Sprintf("Solicitação de reembolso registrada — Protocolo %s", protocol),
		Text: fmt.Sprintf(
			"Olá, %s!\n\nRecebemos sua solicitação de reembolso (Art. 49 do CDC).\n\n"+
				"Protocolo: %s\nValor de referência: R$ %.2f\nPrazo de análise e estorno: até 5 dias úteis.\n\nEquipe LotusControl",
			salonName, protocol, amount,
		),
	})
}

func SendAccountDeleted(to, name string) {
	SendAsync(Email{
		To:      to,
		Subject: "Confirmação de exclusão de conta e dados — LotusControl (LGPD)",
		Text: fmt.Sprintf(
			"Olá, %s!\n\nConfirmamos que sua conta e os dados operacionais do seu salão foram excluídos do LotusControl conforme sua solicitação de autoatendimento (Art. 18 da LGPD).\n"+
				"Eventuais registros mínimos exigidos por obrigação fiscal ou pelo Marco Civil da Internet serão mantidos apenas pelo prazo legal aplicável, sem uso comercial.\n\nEquipe LotusControl",
			name,
		),
	})
}

func SendAddonRequestAdminNotification(to, clientName, companyName, contact, currentPlan, itemLabel string, quantity int, totalPrice float64, notes string, createdAt time.Time) {
	priceLine := "Sob orçamento"
	if totalPrice > 0 {
		priceLine = fmt.Sprintf("R$ %.2f/mês", totalPrice)
	}
	notesLine := strings.TrimSpace(notes)
	if notesLine == "" {
		notesLine = "Nenhuma observação informada."
	}
	SendAsync(Email{
		To:      to,
		Subject: fmt.Sprintf("[LotusControl] Nova solicitação avulsa: %s — %s", itemLabel, companyName),
		Text: fmt.Sprintf(
			"Nova solicitação de adicional registrada no LotusControl!\n\n"+
				"Cliente: %s\n"+
				"Empresa/Salão: %s\n"+
				"Contato: %s\n"+
				"Plano atual: %s\n"+
				"Item solicitado: %s\n"+
				"Quantidade: %d\n"+
				"Valor adicional estimado: %s\n"+
				"Data/Hora: %s\n"+
				"Observações: %s\n\n"+
				"Acesse o painel SuperAdmin > Solicitações Avulsas para atender e atualizar o status.",
			clientName, companyName, contact, currentPlan, itemLabel, quantity, priceLine, createdAt.Format("02/01/2006 15:04"), notesLine,
		),
	})
}

func SendAddonRequestClientConfirmation(to, clientName, companyName, itemLabel string, quantity int, totalPrice float64) {
	priceLine := "Sob orçamento (nossa equipe enviará a proposta)"
	if totalPrice > 0 {
		priceLine = fmt.Sprintf("R$ %.2f/mês", totalPrice)
	}
	SendAsync(Email{
		To:      to,
		Subject: fmt.Sprintf("Recebemos seu pedido de orçamento: %s — LotusControl", itemLabel),
		Text: fmt.Sprintf(
			"Olá, %s!\n\nRecebemos sua solicitação de adicional para %s no LotusControl.\n\n"+
				"Item solicitado: %s\n"+
				"Quantidade: %d\n"+
				"Valor adicional estimado: %s\n"+
				"Status atual: Pendente\n\n"+
				"Nossa equipe já foi notificada e entrará em contato em breve. Você também pode acompanhar o andamento pelo sino de notificações do seu painel.\n\nEquipe LotusControl",
			clientName, companyName, itemLabel, quantity, priceLine,
		),
	})
}

func SendAddonRequestClientStatusUpdate(to, clientName, companyName, itemLabel, statusLabel string, quantity int, appliedExtras int) {
	extraInfo := ""
	if appliedExtras > 0 {
		extraInfo = fmt.Sprintf("\nÓtima notícia: +%d usuário(s) extra(s) já foram adicionados automaticamente ao limite da sua equipe no painel!\n", appliedExtras)
	}
	SendAsync(Email{
		To:      to,
		Subject: fmt.Sprintf("Atualização do seu orçamento (%s): %s — LotusControl", itemLabel, statusLabel),
		Text: fmt.Sprintf(
			"Olá, %s!\n\nO status da sua solicitação de %s (x%d) para %s foi atualizado para: %s.\n%s\n"+
				"Qualquer dúvida, nossa equipe está à disposição.\n\nEquipe LotusControl",
			clientName, itemLabel, quantity, companyName, statusLabel, extraInfo,
		),
	})
}

// NotifySecurityAlert envia alertas estruturados de eventos críticos (ex: lockout repetido, erro 5xx, webhook inválido) para um webhook de monitoramento (Slack/Discord/PagerDuty), se configurado.
func NotifySecurityAlert(event, detail string) {
	webhookURL := strings.TrimSpace(os.Getenv("SECURITY_ALERT_WEBHOOK_URL"))
	if webhookURL == "" {
		return
	}
	go func() {
		payload, _ := json.Marshal(map[string]string{
			"service":   "belezapura-api",
			"event":     event,
			"detail":    detail,
			"timestamp": time.Now().UTC().Format(time.RFC3339),
		})
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, webhookURL, bytes.NewReader(payload))
		if err != nil {
			return
		}
		req.Header.Set("Content-Type", "application/json")
		resp, err := httpClient.Do(req)
		if err == nil && resp != nil {
			_ = resp.Body.Close()
		}
	}()
}
