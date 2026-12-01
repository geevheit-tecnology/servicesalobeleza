# Operadores, Suboperadores e Contratos (DPA) — BelezaPura

| Provedor / Operador | Finalidade | Dados Compartilhados | Status do Contrato / DPA |
| --- | --- | --- | --- |
| **Supabase** | Banco de dados PostgreSQL gerenciado + Auth opcional | Dados cadastrais, agendamentos, assinaturas | [ ] Revisar/assinar DPA no painel Supabase |
| **Vercel** | Hospedagem do frontend React e API Go (Functions) | Tráfego HTTP, IPs de requisição, logs de execução | [ ] Revisar/assinar DPA no painel Vercel |
| **Gateway de Pagamento (ex: Stripe / Asaas / Mercado Pago)** | Cobrança automatizada de assinaturas e webhooks | Identificador do salão, valor, referência de pagamento | [ ] Definir gateway e assinar contrato/DPA |
| **Provedor de E-mail Transacional (Resend / SMTP)** | Envio de recuperação de senha, recibos e avisos de renovação | E-mail e nome do responsável | [ ] Configurar chave e aceitar DPA do provedor |
| **Evolution API / WhatsApp (auto-hospedado)** | Lembretes e confirmações de agendamento (quando ativado) | Telefone e texto da notificação do agendamento | [x] Auto-hospedado no Docker do operador |
