Preciso fazer as seguintes alterações e verificações no sistema LotusControl:

1. Corrigir a responsividade na área do cliente (aba "Página do Salão")

Na área do cliente, na aba Página do Salão, o conteúdo não está centralizado. Revisar o container e o layout dessa aba para que tudo fique centralizado e se adapte bem em desktop, tablet e celular (max-width, margin: auto/flex/grid centralizado, breakpoints consistentes).
Testar em 360px, 768px, 1024px e 1440px, sem rolagem horizontal e sem elementos desalinhados.
Aplicar a mesma verificação nas demais telas, caso o problema se repita.

2. Venda de usuário avulso no plano Essencial

Adicionar a opção de o cliente contratar usuários extras avulsos no plano Essencial, sem precisar mudar de plano.
Permitir escolher a quantidade e exibir o valor adicional (preço por usuário extra configurável pelo administrador).
O limite de usuários do cliente deve ser atualizado conforme os extras contratados.

3. Página de orçamento para adicionais

Criar (ou adaptar) uma página de orçamento como destino específico para solicitações de adicionais.
Quando o cliente quiser adicionar o WhatsApp com IA, ele deve cair nessa página.
A mesma página atende dois casos: novo usuário (extra) e WhatsApp com IA, com seletor para indicar o que deseja contratar.
Campos: nome, empresa, contato, tipo de adicional, quantidade (quando aplicável) e observações.

4. Notificação de solicitações avulsas

Sempre que um cliente pedir algo avulso, avisar o administrador automaticamente (e-mail e/ou notificação no painel, e WhatsApp se possível), com: cliente, plano atual, item solicitado, quantidade e data/hora.
Registrar as solicitações em uma lista no painel admin, com status (pendente, em atendimento, concluído).

5. Auditoria: o sistema entrega o que os planos prometem?

Levantar todas as funcionalidades listadas em cada plano (Essencial e demais) na página de planos/preços e em qualquer texto comercial.
Para cada funcionalidade, verificar no código se ela existe, funciona de ponta a ponta e respeita o limite do plano (ex.: bloqueia ou libera conforme o plano contratado).
Dar atenção especial ao "Agendamento Inteligente": analisar a lógica real implementada (sugestão de horários, prevenção de conflitos, respeito à duração dos serviços e à agenda dos profissionais, intervalos e bloqueios) e testar com cenários reais: dois clientes no mesmo horário, serviço longo em horário apertado, profissional de folga, cancelamento e reagendamento.
Entregar um relatório em tabela com as colunas: funcionalidade prometida | plano | status (funciona / parcial / não existe) | evidência (arquivo/trecho) | o que falta corrigir.
Se algo for prometido e não existir, não inventar: apontar a divergência e sugerir duas opções: implementar a funcionalidade ou ajustar o texto do plano para refletir o que realmente é entregue.

Requisitos gerais:

Manter o padrão visual atual (paleta rosa/vinho).
Não quebrar funcionalidades existentes.
Ao final, listar os arquivos alterados e como testar cada item.