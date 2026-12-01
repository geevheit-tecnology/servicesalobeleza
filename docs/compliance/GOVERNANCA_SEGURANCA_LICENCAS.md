# Governança de Segurança, Licenças e Checklist Periódico — BelezaPura

## 1. Licenças de Uso (Bibliotecas, Fontes e Imagens)
- **Backend Go (`go.mod`):** Gin, GORM, pgx, golang-jwt, google/uuid, golang.org/x/crypto — licenças permissivas (MIT / BSD-3-Clause).
- **Frontend Web (`package.json`):** React 19 (MIT), Vite (MIT), Tailwind CSS (MIT), Lucide Icons (ISC), Recharts (MIT).
- **Fontes:** Google Fonts (`Fraunces`, `Outfit`, `JetBrains Mono`) sob SIL Open Font License (OFL).
- **Imagens:** Imagens ilustrativas de demonstração (Unsplash License) e uploads próprios de cada salão.

## 2. Gestão de Vulnerabilidades e Revisão de Código
- **CI Automático (`.github/workflows/validate.yml`):** Executa `npm audit --omit=dev`, `npm run build`, `go test -race -count=1 ./...` e `go vet ./...` a cada push/PR.
- **SLAs internos recomendados:** Crítica (24h), Alta (7 dias), Média (30 dias), Baixa (próxima release).
- **Checklist de PR:** Validar autenticação, isolamento `salon_id`, sanitização de logs, headers de segurança e ausência de segredos hardcoded.

## 3. Auditoria Periódica de Conformidade (Trimestral)
- [ ] Executar `npm audit --omit=dev` e `govulncheck ./...`
- [ ] Testar restauração real de backup PostgreSQL em banco isolado
- [ ] Revisar usuários `superadmin` ativos e confirmar 2FA habilitado
- [ ] Verificar execução da rotina `cmd/maintenance` (retenção LGPD e lembretes de renovação)
- [ ] Revisar registros de consentimento, solicitações de reembolso e logs de auditoria
