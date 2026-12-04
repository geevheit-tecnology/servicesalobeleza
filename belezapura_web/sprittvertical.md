# MISSÃO: EVOLUIR O SAAS EXISTENTE SEM QUEBRAR FUNCIONALIDADES

## REGRA PRINCIPAL

O projeto já existe e está em desenvolvimento.

Sua missão é identificar, complementar e implementar quatro diferenciais comerciais no sistema atual.

NÃO reconstruir o projeto.
NÃO refatorar o sistema inteiro.
NÃO substituir funcionalidades existentes.
NÃO alterar planos, preços, limites ou permissões comerciais.
NÃO modificar funcionalidades que já funcionam.

Trabalhar exclusivamente por evolução incremental.

---

## ETAPA 1 — DIAGNÓSTICO DO PROJETO

Somente analisar. Não modificar arquivos.

1. Identificar frontend, backend e banco de dados.
2. Mapear a arquitetura existente.
3. Identificar todos os módulos implementados.
4. Identificar o sistema de agendamento.
5. Identificar cadastro de clientes, serviços e profissionais.
6. Identificar a landing page.
7. Identificar integração com WhatsApp.
8. Identificar autenticação e permissões.
9. Identificar estrutura de planos e assinaturas.
10. Identificar funcionalidades e limitações de cada plano.

ENTREGA:
Relatório técnico da estrutura atual.

---

## ETAPA 2 — AUDITORIA DE FUNCIONALIDADES

Verificar os quatro diferenciais solicitados:

1. Shop the Look — Vitrine visual com agendamento pelas fotos.
2. Radar de Retorno — Recorrência automática de clientes.
3. Preenchimento Relâmpago — Recuperação de horários vagos.
4. Modo Instagram — Criação assistida de landing page com IA.

Para cada diferencial, classificar:

- EXISTENTE: já funciona.
- PARCIAL: existe, mas precisa ser complementado.
- INEXISTENTE: precisa ser desenvolvido.

Não duplicar funcionalidades existentes.

ENTREGA:
Tabela mostrando o que já existe e o que realmente precisa ser desenvolvido.

---

## ETAPA 3 — AUDITORIA DOS PLANOS

Identificar todos os planos e suas particularidades.

1. Mapear funcionalidades por plano.
2. Mapear limites de utilização.
3. Identificar permissões.
4. Identificar regras de upgrade e downgrade.
5. Identificar regras do plano Free.

REGRAS:

- Não alterar nomes dos planos.
- Não alterar preços.
- Não alterar limites.
- Não alterar permissões existentes.
- Não modificar regras de assinatura.
- Não liberar novos recursos comercialmente sem aprovação.

ENTREGA:
Matriz atual dos planos e proposta de distribuição dos novos diferenciais.

---

## ETAPA 4 — PLANEJAMENTO TÉCNICO

Apresentar o planejamento de implementação.

Para cada diferencial, informar:

1. Funcionalidade necessária.
2. Componentes existentes que serão reutilizados.
3. Arquivos que precisarão ser criados.
4. Arquivos que precisarão ser alterados.
5. Alterações necessárias no banco de dados.
6. APIs e integrações necessárias.
7. Impactos nos planos.
8. Riscos de regressão.
9. Testes necessários.

Não executar alterações nesta etapa.

ENTREGA:
Plano técnico com ordem de implementação.

AGUARDAR MINHA APROVAÇÃO.

---

## ETAPA 5 — PREPARAÇÃO DO AMBIENTE

Após aprovação:

1. Verificar o estado do Git.
2. Criar uma branch específica para as alterações.
3. Preservar alterações existentes.
4. Garantir backup e possibilidade de rollback.
5. Preparar migrations incrementais.
6. Preparar mecanismo de ativação e desativação dos novos módulos.

Não executar migrations destrutivas.

---

## ETAPA 6 — IMPLEMENTAÇÃO INCREMENTAL

Implementar um módulo por vez, nesta ordem:

*6.1 — Shop the Look*
- Galeria de fotos.
- Associação com serviços existentes.
- Agendamento pela foto.
- Reutilização da agenda atual.

*6.2 — Radar de Retorno*
- Configuração de recorrência.
- Identificação de clientes elegíveis.
- Agendamento de mensagens.
- Integração com WhatsApp existente.
- Link de retorno.

*6.3 — Preenchimento Relâmpago*
- Identificação de horários cancelados.
- Lista de espera.
- Campanhas de oportunidade.
- Reserva temporária.
- Confirmação sem duplicidade.

*6.4 — Modo Instagram com IA*
- Upload de imagens.
- Importação assistida de preços.
- Sugestões de textos e identidade visual.
- Geração de landing page.
- Integração com a landing page existente.

REGRAS:

- Não implementar módulos simultaneamente.
- Não substituir funcionalidades existentes.
- Reutilizar componentes e serviços existentes.
- Não introduzir dependências sem justificativa.
- Não alterar contratos de APIs existentes sem necessidade e aprovação.

Após cada módulo, parar e apresentar os resultados.

---

## ETAPA 7 — PLANOS E TESTES NO FREE

Preparar os novos diferenciais para testes no ambiente Free.

1. Preservar todas as regras comerciais atuais.
2. Criar liberação administrativa temporária, se necessária.
3. Permitir ativar e desativar individualmente cada diferencial.
4. Não modificar o plano contratado.
5. Não alterar limites comerciais.
6. Validar permissões no backend.
7. Impedir acesso indevido por outros estabelecimentos.

A liberação para testes não significa inclusão definitiva no plano Free.

A distribuição comercial dependerá da minha aprovação.

---

## ETAPA 8 — TESTES DE REGRESSÃO

Verificar se continuam funcionando:

- Login.
- Cadastro de estabelecimentos.
- Cadastro de clientes.
- Cadastro de profissionais.
- Cadastro de serviços.
- Agenda.
- Agendamentos.
- Cancelamentos.
- Reagendamentos.
- Confirmações.
- Pagamento de sinal.
- WhatsApp.
- Landing page.
- Planos.
- Assinaturas.
- Permissões.
- Painel administrativo.

Executar testes dos novos módulos e testes de regressão dos módulos existentes.

Corrigir qualquer problema antes de considerar a entrega concluída.

---

## ETAPA 9 — ENTREGA

Apresentar relatório contendo:

1. Funcionalidades implementadas.
2. Funcionalidades reutilizadas.
3. Arquivos criados.
4. Arquivos modificados.
5. Migrations realizadas.
6. Testes executados.
7. Resultado dos testes.
8. Problemas encontrados.
9. Pendências.
10. Instruções para homologação.

Não declarar concluído algo que tenha apenas interface visual ou dados simulados.

---

## PROTOCOLO DE EXECUÇÃO

O trabalho deverá seguir obrigatoriamente esta sequência:

ETAPA 1 → ETAPA 2 → ETAPA 3 → ETAPA 4 → APROVAÇÃO → ETAPA 5 → ETAPA 6 → ETAPA 7 → ETAPA 8 → ETAPA 9.

Não avançar automaticamente entre etapas que exigem aprovação.

Não fazer alterações fora do escopo.

Não inventar funcionalidades adicionais.

Não tomar decisões comerciais sem autorização.

*PRIORIDADE MÁXIMA: PRESERVAR O SISTEMA ATUAL, SUAS FUNCIONALIDADES, SEUS PLANOS E SUAS REGRAS DE NEGÓCIO.*

INSTRUÇÃO INICIAL: EXECUTE SOMENTE AS ETAPAS 1, 2, 3 E 4. NÃO ALTERE NENHUM ARQUIVO. APRESENTE O DIAGNÓSTICO E AGUARDE MINHA APROVAÇÃO.