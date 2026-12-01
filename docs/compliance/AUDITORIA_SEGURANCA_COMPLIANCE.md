# Auditoria de Segurança e Compliance — BelezaPura SaaS

**Data da auditoria:** 30/11/2026  
**Escopo:** Backend Go (`belezapura_go_api`), Frontend Web (`belezapura_web`), Infraestrutura (`vercel.json`, `docker-compose.yml`, `supabase/migrations`, `.github/workflows/validate.yml`), Operação (`scripts/`, `docs/`).

## Stack Identificada

| Camada | Tecnologia / Provedor |
| --- | --- |
| **Frontend Web** | React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + React Router 7 |
| **Backend API** | Go 1.26 + Gin + GORM + pgx/v5 |
| **Banco de Dados** | PostgreSQL gerenciado no **Supabase** (Transaction Pooler porta 6543, `sslmode=require`, RLS ativo via migração `20261124000000_golive_006_and_rls.sql`) |
| **Autenticação** | JWT HS256 próprio (expiração 8h, `token_version` revogável, lockout de 5 tentativas) + suporte opcional a **Supabase Auth** |
| **Pagamentos / Assinaturas** | PIX manual (geração EMVCo/BR Code + conferência manual pelo SuperAdmin). **Nenhum gateway automatizado (Stripe/Mercado Pago/Asaas) estava integrado** — nesta sprint adicionamos suporte a webhook assinado (HMAC-SHA256 / Stripe-Signature), autoatendimento de cancelamento, reembolso CDC 7 dias, recibos e e-mail de aviso de renovação |
| **Hospedagem** | Frontend e API Go na **Vercel** (`servicesalobeleza.vercel.app` e `belezapura-api.vercel.app`) + Docker Compose opcional para Evolution API (WhatsApp) e Redis |
| **Mobile (paralelo)** | Flutter (`belezapura_flutter`) |

---

## Tabela de Auditoria (40 Itens — Estado Inicial vs. Risco)

### Segurança e Proteção (1–10)

| # | Item | Status Inicial | Arquivo / Trecho Relacionado | Risco |
| --- | --- | --- | --- | --- |
| 1 | Autenticação segura (MFA opcional, sessões/tokens com expiração, recuperação de senha segura) | ⚠️ Parcial | `internal/middleware/auth.go`, `internal/handler/auth.go`, `pages/Login.tsx:156`, `pages/SuperAdminLogin.tsx:148` | Alto — Sem recuperação de senha segura (link quebrado `#` no admin), sem endpoint de logout/revogação de token, sem MFA/TOTP opcional. |
| 2 | Controle de acesso (RBAC, isolamento entre usuários/tenants, checagem no backend) | ⚠️ Parcial | `internal/middleware/auth.go`, `internal/handler/superadmin.go:760,837`, `supabase/migrations/20261124000000_golive_006_and_rls.sql` | Médio — Isolamento por `salon_id` e RLS estão sólidos, mas `CreateUser`/`UpdateUser` não validavam allowlist de roles (default `"admin"` inválido) e `DeleteUser` permitia auto-exclusão do último superadmin. |
| 3 | Criptografia de dados sensíveis (em repouso) | ⚠️ Parcial | `internal/db/models.go`, Supabase AES-256 | Médio — Banco gerenciado criptografa em disco, mas não havia criptografia em camada de aplicação (AES-256-GCM) para segredos TOTP/tokens e hashes SHA-256 para tokens de recuperação. |
| 4 | HTTPS/TLS (forçar HTTPS, HSTS, cookies Secure/HttpOnly/SameSite) | ⚠️ Parcial | `belezapura_web/vercel.json`, `internal/middleware/security.go` | Médio — Vercel provê HTTPS, mas faltava header `Strict-Transport-Security` (HSTS) na API Go e no `vercel.json`. |
| 5 | Hashing de senhas (bcrypt/argon2) | ✅ Ok | `internal/handler/onboarding.go:259`, `internal/handler/superadmin.go:754,819` | Baixo — Utiliza `bcrypt.GenerateFromPassword` com salt aleatório por senha. |
| 6 | SQL Injection (queries parametrizadas/ORM) | ✅ Ok | `internal/handler/*.go`, `internal/db/*.go` | Baixo — Todas as consultas usam GORM ou placeholders parametrizados (`?`); telefone no webhook é sanitizado para dígitos (`\D`). |
| 7 | XSS/CSRF (sanitização, CSP, tokens CSRF) | ⚠️ Parcial | `belezapura_web/vercel.json`, `internal/middleware/security.go` | Médio — React escapa DOM e Bearer JWT mitiga CSRF de cookies, mas faltava header `Content-Security-Policy` (CSP) no frontend e na API. |
| 8 | Rate limiting (login, cadastro, APIs) | ⚠️ Parcial | `internal/router/router.go:76-82`, `internal/middleware/security.go:43` | Médio — Presente em login/onboarding/agendamento/webhook, mas ausente nas demais rotas públicas/privadas, sem `Retry-After` e sem teto de memória no mapa de IPs. |
| 9 | Proteção de APIs (validação de entrada, CORS restrito, autenticação em todas as rotas) | ⚠️ Parcial | `internal/router/router.go`, `internal/handler/auth.go:127`, `onboarding.go:122`, `salon.go:349` | Médio — CORS e autenticação corretos, mas vários handlers retornavam `err.Error()` bruto do validador (vazando nomes de structs Go) e faltava `Cache-Control: no-store` em respostas autenticadas. |
| 10 | Auditoria de dependências (npm audit / go / secrets) | ⚠️ Parcial | `belezapura_web/package.json`, `docker-compose.yml:25,46,72`, `.github/workflows/validate.yml` | Médio — `npm audit --omit=dev` retornou 0 vulnerabilidades, mas `docker-compose.yml` trazia senhas/tokens fallback hardcoded (`belezapura_secret_token_2026`, `belezapura_redis_secret`). |

### LGPD e Privacidade (11–20)

| # | Item | Status Inicial | Arquivo / Trecho Relacionado | Risco |
| --- | --- | --- | --- | --- |
| 11 | Política de Privacidade | ⚠️ Parcial | `belezapura_web/src/pages/Privacy.tsx` | Médio — Página existente e bem estruturada, mas sem dados formais do fornecedor (`[RAZÃO SOCIAL]`, `[CNPJ]`), sem tabela de retenção, sem lista de suboperadores e sem menção a cookies/IA. |
| 12 | Bases legais documentadas | ⚠️ Parcial | `belezapura_web/src/pages/Privacy.tsx:96` | Médio — Resumida na página pública, mas sem documento interno ROPA mapeando cada dado, finalidade e base legal. |
| 13 | Minimização de dados (coletar só o necessário) | ✅ Ok | `internal/handler/public.go:114`, `internal/db/models.go` | Baixo — Agendamento público coleta apenas nome e telefone; sem biometria ou dados sensíveis de saúde. |
| 14 | Finalidades documentadas | ⚠️ Parcial | `belezapura_web/src/pages/Privacy.tsx:70` | Médio — Necessita detalhamento de retenção, comunicações transacionais e automação WhatsApp/IA. |
| 15 | Gestão de consentimento | ❌ Ausente | `belezapura_web/src/pages/Onboarding.tsx:987`, `internal/handler/onboarding.go` | Alto — Checkbox existia apenas no frontend sem gravação de timestamp, versão e IP no banco; sem gestão de consentimento de cookies. |
| 16 | Política de Cookies (banner com essenciais/desempenho/publicidade) | ❌ Ausente | `belezapura_web/src/App.tsx` | Alto — Não existiam página `/cookies` nem banner de consentimento categorizado. |
| 17 | Direitos dos titulares (acesso, correção, portabilidade) | ❌ Ausente | `belezapura_web/src/pages/Privacy.tsx:195` | Alto — Apenas e-mail manual; sem endpoint/tela de portabilidade (`GET /api/account/export`) nem portal de privacidade. |
| 18 | Exclusão de dados (autoatendimento + remoção real) | ❌ Ausente | `belezapura_web/src/pages/dashboard/views/ConfiguracoesView.tsx` | Alto — Não havia autoatendimento de exclusão de conta nem remoção física/anonimização dos dados do tenant. |
| 19 | Retenção de dados (prazos e rotina de limpeza) | ❌ Ausente | `belezapura_go_api/cmd/` | Médio — Sem tabela formal de prazos e sem rotina automatizada de expurgo/limpeza de tokens expirados e contas removidas. |
| 20 | Contratos com operadores (gateway, hospedagem, e-mail, etc.) | ❌ Ausente | `docs/` | Médio — Sem inventário de suboperadores e checklist de DPAs (Supabase, Vercel, gateway, e-mail, WhatsApp). |

### Consumidor e Negócios (21–30)

| # | Item | Status Inicial | Arquivo / Trecho Relacionado | Risco |
| --- | --- | --- | --- | --- |
| 21 | Termos de Uso (com aceite registrado) | ⚠️ Parcial | `belezapura_web/src/pages/Terms.tsx`, `Onboarding.tsx:987` | Alto — Texto existe, mas sem persistência de aceite no backend (`terms_accepted_at`, `terms_version`, `terms_accepted_ip`) e sem dados do fornecedor no rodapé. |
| 22 | Transparência de preços | ✅ Ok | `belezapura_web/src/components/PlanCatalog.tsx`, `Onboarding.tsx` | Baixo — Preços claros em BRL/mês, período de teste explícito e aviso de ausência de débito automático. |
| 23 | Cobranças transparentes (recibos, e-mail antes de renovar) | ❌ Ausente | `internal/handler/salon.go`, `internal/handler/superadmin.go` | Alto — Sem visualização/emissão de recibos para o salão, sem disparo de e-mail transacional de recibo ou aviso prévio de renovação. |
| 24 | Cancelamento de assinatura fácil (autoatendimento, sem fricção) | ❌ Ausente | `belezapura_web/src/pages/SalonDashboard.tsx`, `internal/handler/salon.go` | Alto — Cancelamento exigia intervenção manual do SuperAdmin; viola expectativa de cancelamento facilitado (CDC / Decreto do E-commerce). |
| 25 | Política de reembolso (7 dias, CDC) | ❌ Ausente | `belezapura_web/src/App.tsx` | Alto — Sem página `/reembolso` (Art. 49 do CDC) e sem fluxo de solicitação de reembolso no painel. |
| 26 | Identificação do fornecedor (razão social, CNPJ, contato no rodapé) | ❌ Ausente | `Marketing.tsx:976`, `Terms.tsx:292`, `Privacy.tsx:360`, `Contact.tsx:299` | Alto — Rodapé exibia apenas nome comercial sem razão social, CNPJ ou endereço/e-mail formal (Decreto 7.962/2013). |
| 27 | Publicidade transparente | ⚠️ Parcial | `belezapura_web/src/pages/Marketing.tsx:689-762` | Baixo — Vitrine demonstrativa usava dados simulados sem rótulo explícito de "Dados ilustrativos". |
| 28 | Depoimentos autênticos | ⚠️ Parcial | `belezapura_go_api/internal/handler/reviews.go`, `Marketing.tsx` | Baixo — Depoimentos do salão são gerenciados pelo próprio salão; vitrine comercial precisava de aviso claro de exemplos ilustrativos. |
| 29 | Licenças de uso (bibliotecas, fontes, imagens) | ⚠️ Parcial | `package.json`, `go.mod`, `ClientView.tsx:421` | Baixo — Dependências MIT/BSD/Apache, Google Fonts (OFL) e Unsplash; faltava inventário consolidado de licenças e verificação de uso comercial. |
| 30 | Transparência sobre IA (avisar quando houver IA, limitações) | ⚠️ Parcial | `PlanCatalog.tsx:55,237`, `SuperAdmin.tsx:963`, `SalonDashboard.tsx:488` | Médio — Menciona "Bot IA 24h" / "IA Zap" sem aviso claro de que respostas automatizadas possuem limitações e exigem revisão humana. |

### Produção e Responsabilidade (31–40)

| # | Item | Status Inicial | Arquivo / Trecho Relacionado | Risco |
| --- | --- | --- | --- | --- |
| 31 | Backups automatizados (com teste de restauração) | ⚠️ Parcial | `scripts/backup-postgres.py`, `docs/operations/belezapura-backup.timer`, `docs/validation/2026-11-07-restore-manifest.json` | Médio — Script validado com SHA-256 e `pg_restore --list`, mas agendador externo depende de ativação no ambiente do proprietário + rotina periódica de restore drill. |
| 32 | Logs seguros (sem dados sensíveis/senhas/tokens) | ⚠️ Parcial | `internal/handler/whatsapp_webhook.go:95,120,126`, `internal/whatsapp/whatsapp.go:79` | Médio — Webhook e cliente WhatsApp gravavam número de telefone completo e conteúdo da mensagem do cliente em logs. |
| 33 | Monitoramento de ameaças e erros (alertas) | ⚠️ Parcial | `scripts/check-health.py`, `docs/operations/belezapura-monitor.timer` | Médio — Health check existente, mas sem alerta estruturado de erros 5xx/tentativas suspeitas ou integração opcional de webhook de alerta. |
| 34 | Plano de resposta a incidentes | ❌ Ausente | `docs/` | Alto — Sem runbook formal de contenção, erradicação, recuperação e comunicação. |
| 35 | Notificação de incidentes (ANPD e titulares) | ❌ Ausente | `docs/` | Alto — Sem procedimento e template conforme Resolução CD/ANPD nº 15/2024 (prazo de 3 dias úteis). |
| 36 | Testes de segurança | ⚠️ Parcial | `middleware/auth_test.go`, `handler/auth_test.go`, `identity/supabase_test.go` | Médio — Bons testes de JWT/lockout/rate limit, mas faltavam testes de headers CSP/HSTS, criptografia, TOTP MFA, assinatura de webhook de pagamento, mascaramento de logs e RBAC. |
| 37 | Revisão de código | ⚠️ Parcial | `.github/workflows/validate.yml` | Baixo — CI roda testes/build/npm audit, mas sem `govulncheck` nem checklist formal de revisão de segurança em PR. |
| 38 | Privilégios administrativos (menor privilégio, 2FA no admin) | ⚠️ Parcial | `internal/middleware/auth.go`, `internal/handler/superadmin.go` | Alto — SuperAdmin sem opção de 2FA/TOTP e sem proteção contra remoção do próprio usuário admin. |
| 39 | Gestão de vulnerabilidades | ⚠️ Parcial | `.github/workflows/validate.yml` | Médio — Apenas `npm audit` em CI; sem política de SLA de correção nem varredura de dependências Go. |
| 40 | Auditoria de conformidade (checklist periódico) | ❌ Ausente | `docs/` | Médio — Sem checklist trimestral/semestral documentado para reavaliação LGPD/CDC/Segurança. |
