# Registro de Operações de Tratamento (ROPA), Bases Legais e Retenção — BelezaPura

## 1. Bases Legais e Finalidades (Art. 7º da LGPD)

| Categoria de Dados | Titular | Finalidade | Base Legal (LGPD) |
| --- | --- | --- | --- |
| Nome, e-mail, senha (bcrypt), CPF/CNPJ, endereço, chave PIX | Gestor / Salão | Cadastro, autenticação, operação do painel, emissão de cobrança e recibos | Execução de contrato (Art. 7º, V) |
| Nome, telefone/WhatsApp | Cliente final | Agendamento online, confirmação e lembretes de horário | Execução de contrato / procedimentos preliminares (Art. 7º, V) |
| Registros de consentimento (IP, data/hora, versão) | Usuário / Visitante | Comprovar aceite de Termos, Privacidade e preferências de Cookies | Cumprimento de obrigação legal e exercício regular de direitos (Art. 7º, II e VI) |
| Logs de acesso, auditoria administrativa e lockout | Usuário / Admin | Segurança da informação, prevenção a fraudes e Marco Civil (Art. 15) | Cumprimento de obrigação legal (Art. 7º, II) e Legítimo Interesse (Art. 7º, IX) |
| Pagamentos, referências e pedidos de reembolso | Salão | Faturamento, contabilidade fiscal e direito de arrependimento (Art. 49 CDC) | Obrigação legal/fiscal (Art. 7º, II) e Execução de contrato (Art. 7º, V) |

## 2. Política de Retenção e Descarte Automatizado

| Dado / Registro | Prazo de Retenção | Procedimento de Descarte |
| --- | --- | --- |
| Dados operacionais da conta/salão | Enquanto a conta estiver ativa | Exclusão imediata e definitiva via `DELETE /api/account` (autoatendimento) |
| Registros marcados para exclusão (`soft-delete`) | Até 30 dias após exclusão lógica | Remoção física via `go run ./cmd/maintenance` |
| Tokens de recuperação de senha | 30 minutos (validade) / 7 dias (histórico) | Expurgo automático via `go run ./cmd/maintenance` |
| Logs de acesso à aplicação (Marco Civil) | Mínimo 6 meses | Rotação e expurgo após o prazo legal |
| Registros fiscais e comprovantes de pagamento | 5 anos (legislação fiscal/tributária) | Anonimização após prazo legal quando aplicável |

## 3. Execução da Rotina de Limpeza e Avisos de Renovação

```bash
cd belezapura_go_api
go run ./cmd/maintenance          # executa limpeza de retenção e avisos de renovação
go run ./cmd/maintenance -dry-run # apenas simula sem alterar dados
```
