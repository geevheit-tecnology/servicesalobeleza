# Plano de Resposta a Incidentes e Notificação ANPD — BelezaPura

Baseado na **Resolução CD/ANPD nº 15/2024** e no **Art. 48 da LGPD**.

## 1. Fases de Resposta
1. **Detecção e Triagem:** Monitoramento via `/health`, alertas `SECURITY_ALERT_WEBHOOK_URL` e logs de auditoria (`admin_audit_logs`).
2. **Contenção Imediata:**
   - Revogar sessões comprometidas incrementando `token_version` no banco ou rotacionando `JWT_SECRET` / `APP_ENCRYPTION_KEY`.
   - Bloquear conta/IP abusivo e desativar webhooks ou integrações afetadas.
3. **Erradicação e Recuperação:**
   - Corrigir a vulnerabilidade, validar com `go test -race ./...`, e restaurar backup íntegro (`scripts/backup-postgres.py` + `pg_restore`) se houver corrupção de dados.
4. **Análise Pós-Incidente:** Documentar causa raiz, impacto e medidas preventivas.

## 2. Comunicação à ANPD e aos Titulares (Prazo: 3 dias úteis)
Caso o incidente possa acarretar risco ou dano relevante aos titulares:
- **Prazo:** Comunicar à ANPD e aos titulares afetados em até **3 (três) dias úteis** contados do conhecimento do incidente (Res. CD/ANPD nº 15/2024).
- **Conteúdo mínimo da comunicação:**
  - Descrição da natureza e categoria dos dados pessoais afetados;
  - Número aproximado de titulares e salões impactados;
  - Medidas técnicas e de segurança utilizadas para proteção (ex.: bcrypt, TLS, AES-256-GCM, RLS);
  - Riscos relacionados ao incidente e medidas adotadas para reverter ou mitigar os efeitos;
  - Contato do Encarregado (DPO): **[E-MAIL]**.
