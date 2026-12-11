package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"belezapura_go_api/internal/db"
)

type basicAIUsageStatus struct {
	Limit        int    `json:"limit"`
	Used         int    `json:"used"`
	Remaining    int    `json:"remaining"`
	Month        string `json:"month"`
	Plan         string `json:"plan"`
	ProviderMode string `json:"providerMode"` // gemini | groq | local
}

func ensureBasicAIUsageTable() {
	if db.DB == nil {
		return
	}
	_ = db.DB.Exec(`CREATE TABLE IF NOT EXISTS ai_assistant_usages (
		salon_id UUID NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
		month TEXT NOT NULL,
		used INTEGER NOT NULL DEFAULT 0,
		updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
		PRIMARY KEY (salon_id, month)
	)`).Error
}

func planBasicAILimit(p db.Plan) int {
	switch inferPlanCategory(p) {
	case "Completo / VIP":
		return 150
	case "Intermediário / Equipe":
		return 50
	default:
		return 20
	}
}

func currentBasicAIProvider() string {
	if strings.TrimSpace(os.Getenv("GEMINI_API_KEY")) != "" {
		return "gemini"
	}
	if strings.TrimSpace(os.Getenv("GROQ_API_KEY")) != "" {
		return "groq"
	}
	return "local"
}

func getBasicAIUsage(salonID string) basicAIUsageStatus {
	ensureBasicAIUsageTable()
	plan, _ := salonPlanAndStatus(salonID)
	limit := planBasicAILimit(plan)
	month := currentWhatsAppMonth()
	var used int
	_ = db.DB.Raw("SELECT COALESCE(used, 0) FROM ai_assistant_usages WHERE salon_id = ? AND month = ?", salonID, month).Scan(&used).Error
	remaining := limit - used
	if remaining < 0 {
		remaining = 0
	}
	return basicAIUsageStatus{
		Limit:        limit,
		Used:         used,
		Remaining:    remaining,
		Month:        month,
		Plan:         plan.Name,
		ProviderMode: currentBasicAIProvider(),
	}
}

func consumeBasicAIQuota(salonID string, limit int, month string) bool {
	ensureBasicAIUsageTable()
	var used int
	res := db.DB.Raw(`INSERT INTO ai_assistant_usages (salon_id, month, used, updated_at)
		VALUES (?, ?, 1, now())
		ON CONFLICT (salon_id, month) DO UPDATE
		SET used = ai_assistant_usages.used + 1, updated_at = now()
		WHERE ai_assistant_usages.used < ?
		RETURNING used`, salonID, month, limit).Scan(&used)
	return res.Error == nil && used > 0
}

// GET /api/salon/ai-assistant/usage
func GetBasicAIUsage(c *gin.Context) {
	salonID := c.GetString("salonId")
	c.JSON(http.StatusOK, getBasicAIUsage(salonID))
}

func callGeminiFreeBasicAI(ctx context.Context, prompt string) (string, error) {
	apiKey := strings.TrimSpace(os.Getenv("GEMINI_API_KEY"))
	if apiKey == "" {
		return "", fmt.Errorf("no gemini key")
	}
	model := strings.TrimSpace(os.Getenv("GEMINI_MODEL"))
	if model == "" {
		model = "gemini-2.0-flash"
	}
	payload := map[string]interface{}{
		"contents": []map[string]interface{}{
			{"parts": []map[string]string{{"text": prompt}}},
		},
		"generationConfig": map[string]interface{}{
			"temperature":     0.7,
			"maxOutputTokens": 450,
		},
	}
	body, _ := json.Marshal(payload)
	url := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s", model, apiKey)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	client := &http.Client{Timeout: 12 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		return "", fmt.Errorf("gemini status %d", resp.StatusCode)
	}
	var parsed struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil {
		return "", err
	}
	if len(parsed.Candidates) == 0 || len(parsed.Candidates[0].Content.Parts) == 0 {
		return "", fmt.Errorf("empty gemini response")
	}
	return strings.TrimSpace(parsed.Candidates[0].Content.Parts[0].Text), nil
}

func callGroqFreeBasicAI(ctx context.Context, prompt string) (string, error) {
	apiKey := strings.TrimSpace(os.Getenv("GROQ_API_KEY"))
	if apiKey == "" {
		return "", fmt.Errorf("no groq key")
	}
	model := strings.TrimSpace(os.Getenv("GROQ_MODEL"))
	if model == "" {
		model = "llama-3.1-8b-instant"
	}
	payload := map[string]interface{}{
		"model": model,
		"messages": []map[string]string{
			{"role": "system", "content": "Você é um assistente de marketing e atendimento para salões de beleza, clínicas de estética, bronzeamento e nail designers no Brasil. Responda sempre em português do Brasil, de forma curta, natural e pronta para copiar e colar."},
			{"role": "user", "content": prompt},
		},
		"temperature": 0.7,
		"max_tokens":  400,
	}
	body, _ := json.Marshal(payload)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.groq.com/openai/v1/chat/completions", bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+apiKey)
	client := &http.Client{Timeout: 12 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		return "", fmt.Errorf("groq status %d", resp.StatusCode)
	}
	var parsed struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil {
		return "", err
	}
	if len(parsed.Choices) == 0 {
		return "", fmt.Errorf("empty groq response")
	}
	return strings.TrimSpace(parsed.Choices[0].Message.Content), nil
}

func localBasicAIFallback(task, salonName, topic, tone string) string {
	if salonName == "" {
		salonName = "nosso espaço"
	}
	cleanTopic := strings.TrimSpace(topic)
	if cleanTopic == "" {
		cleanTopic = "nossos procedimentos"
	}

	switch task {
	case "bio":
		if tone == "elegante" {
			return fmt.Sprintf("✨ %s — Beleza, cuidado e sofisticação em cada detalhe.\nEspecialistas em %s com atendimento individual e hora marcada.\n👇 Garanta seu horário online 24h pelo link abaixo!", salonName, cleanTopic)
		}
		if tone == "direto" {
			return fmt.Sprintf("✨ %s\nEspecialidade: %s.\nAtendimento com hora marcada e sem espera.\n📅 Agende online pelo link na bio!", salonName, cleanTopic)
		}
		return fmt.Sprintf("🌸 Bem-vinda ao %s!\nRealçamos sua beleza natural com carinho em %s.\n⏰ Atendimento com hora marcada e agendamento online 24h — clique no link para reservar!", salonName, cleanTopic)

	case "service_desc":
		if tone == "elegante" {
			return fmt.Sprintf("Procedimento exclusivo de %s realizado com técnicas atualizadas e produtos selecionados. Experiência personalizada no %s para realçar sua beleza com acabamento impecável e duradouro.", cleanTopic, salonName)
		}
		if tone == "direto" {
			return fmt.Sprintf("%s com acabamento profissional, produtos de alta qualidade e atendimento individual com hora marcada no %s.", cleanTopic, salonName)
		}
		return fmt.Sprintf("Um momento especial de autocuidado! Nosso procedimento de %s no %s é feito com toda atenção aos detalhes para você sair se sentindo ainda mais linda e confiante.", cleanTopic, salonName)

	case "whatsapp_reminder":
		if tone == "elegante" {
			return fmt.Sprintf("Olá! ✨ Passando em nome do *%s* para confirmar seu horário de *%s*.\n\nCaso precise ajustar algum detalhe, é só responder por aqui. Será um prazer receber você!", salonName, cleanTopic)
		}
		if tone == "direto" {
			return fmt.Sprintf("Oi! Lembrete do seu horário no *%s* para *%s*. Podemos confirmar sua presença? Responda SIM para confirmar.", salonName, cleanTopic)
		}
		return fmt.Sprintf("Oi, tudo bem? 🌸 Aqui é do *%s*!\nPassando para lembrar do seu atendimento de *%s*. Estamos te esperando com muito carinho! Pode confirmar sua presença por aqui?", salonName, cleanTopic)

	default: // promo
		if tone == "elegante" {
			return fmt.Sprintf("✨ Condição especial no *%s*!\n\nPreparamos vagas exclusivas para *%s* nesta semana. Garanta seu horário diretamente pela nossa agenda online antes que esgote!", salonName, cleanTopic)
		}
		if tone == "direto" {
			return fmt.Sprintf("🔥 Vagas abertas no *%s* para *%s*!\nReserve agora online com hora marcada pelo nosso link.", salonName, cleanTopic)
		}
		return fmt.Sprintf("Oi! 💕 Faz tempo que não cuidamos de você aqui no *%s*!\nEstamos com horários especiais abertos para *%s* nesta semana. Clique no nosso link e reserve o melhor horário para você! ✨", salonName, cleanTopic)
	}
}

// POST /api/salon/ai-assistant/generate
func GenerateBasicAIContent(c *gin.Context) {
	salonID := c.GetString("salonId")
	var body struct {
		Task  string `json:"task" binding:"required,oneof=bio service_desc whatsapp_reminder promo"`
		Topic string `json:"topic" binding:"max=300"`
		Tone  string `json:"tone" binding:"omitempty,oneof=acolhedor elegante direto"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Selecione um tipo de texto válido."})
		return
	}
	if body.Tone == "" {
		body.Tone = "acolhedor"
	}

	usage := getBasicAIUsage(salonID)
	if !consumeBasicAIQuota(salonID, usage.Limit, usage.Month) {
		c.JSON(http.StatusTooManyRequests, gin.H{
			"error": fmt.Sprintf("Você atingiu o limite de %d gerações gratuitas deste mês no seu plano. A franquia renova no dia 1º.", usage.Limit),
		})
		return
	}

	var salon db.Salon
	_ = db.DB.Select("name").First(&salon, "id = ?", salonID).Error

	taskInstruction := map[string]string{
		"bio":               "Crie uma bio curta (até 3 linhas) para a página do salão e Instagram",
		"service_desc":      "Crie uma descrição curta e atrativa (até 3 linhas) para um procedimento do catálogo",
		"whatsapp_reminder": "Crie uma mensagem curta de lembrete/confirmação de horário para WhatsApp",
		"promo":             "Crie uma mensagem curta de promoção ou reativação de clientes para WhatsApp/Instagram",
	}[body.Task]

	prompt := fmt.Sprintf(
		"%s.\nSalão: %s\nAssunto/Serviço: %s\nTom de voz: %s\nRegras: responda apenas com o texto pronto em português do Brasil, sem aspas extras e sem explicações.",
		taskInstruction, salon.Name, strings.TrimSpace(body.Topic), body.Tone,
	)

	ctx, cancel := context.WithTimeout(c.Request.Context(), 12*time.Second)
	defer cancel()

	text := ""
	source := "local"
	if os.Getenv("GEMINI_API_KEY") != "" {
		if out, err := callGeminiFreeBasicAI(ctx, prompt); err == nil && out != "" {
			text = out
			source = "gemini"
		}
	}
	if text == "" && os.Getenv("GROQ_API_KEY") != "" {
		if out, err := callGroqFreeBasicAI(ctx, prompt); err == nil && out != "" {
			text = out
			source = "groq"
		}
	}
	if text == "" {
		text = localBasicAIFallback(body.Task, salon.Name, body.Topic, body.Tone)
		source = "local"
	}

	updatedUsage := getBasicAIUsage(salonID)
	c.JSON(http.StatusOK, gin.H{
		"text":   text,
		"source": source,
		"usage":  updatedUsage,
	})
}
