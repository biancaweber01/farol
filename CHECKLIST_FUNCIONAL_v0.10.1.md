# Checklist Funcional — Auditoria Completa v0.10.1

Este checklist cobre **tudo que foi entregue até a v0.10.0** (Fatias 0–3 de arquitetura, correção de duplicação de clientes, "Meu Dia", Sinais de Risco). É a base da bateria de regressão sistêmica desta sprint. Cada item é testado individualmente e o resultado é registrado na `MATRIZ_RASTREABILIDADE_v0.10.1.md`.

Convenção de ID: `[MÓDULO]-[NÚMERO]`.

---

## NAV — Navegação e Shell (17 pontos de entrada)

- NAV-01: Aplicação abre direto em "Meu Dia" (tela inicial), sem erro de console.
- NAV-02: Todos os 16 itens da sidebar levam à rota correta.
- NAV-03: Nenhum ícone da sidebar aparece vazio/quebrado.
- NAV-04: Busca global (`Ctrl+K` ou clique) encontra cliente por nome parcial.
- NAV-05: Busca global mostra indicador de farol e de sinal de risco (emoji) quando aplicável.
- NAV-06: Alternância de modo claro/escuro funciona em todas as telas visitadas.
- NAV-07: Badge de sinais críticos na sidebar reflete a contagem real.
- NAV-08: Badge de SACs abertos na sidebar reflete a contagem real.
- NAV-09: Badge de clientes críticos (Farol) na sidebar reflete a contagem real.
- NAV-10: Botão "+" no topo abre modal de novo cliente.
- NAV-11: Rodapé da sidebar mostra nome e versão do produto.
- NAV-12: Aba "Sobre" em Configurações mostra identidade e contagem de clientes corretas.

## MD — Meu Dia (Feed Inteligente)

- MD-01: Card de resumo do dia mostra contagens reais (visitas hoje, SACs críticos, clientes críticos, sem contato, planos vencidos).
- MD-02: Feed "O que mudou" mostra eventos reais da carteira do usuário logado.
- MD-03: Detector de farol alterado gera evento correto ao simular mudança real de farol.
- MD-04: Detector de Health Score alterado gera evento com valores antes/depois corretos.
- MD-05: Detector de "sem visita" trata corretamente cliente nunca visitado (não deve ser omitido).
- MD-06: Detector de SAC crítico aparece no feed.
- MD-07: Detector de sinal de risco aparece no feed com prioridade alta.
- MD-08: Ações rápidas do feed (abrir cliente, registrar visita, criar plano) funcionam.
- MD-09: Botão "Ver agenda" navega corretamente.
- MD-10: Botão "Minha Carteira" navega corretamente.
- MD-11: Timestamp de último acesso é atualizado após visitar a tela.
- MD-12: Feed não excede o limite de itens configurado (sem virar histórico infinito).

## MC — Minha Carteira

- MC-01: Tela carrega KPIs pessoais do usuário logado.
- MC-02: Listas de "clientes que exigem atenção", "planos vencidos", "sem contato", "estratégicos sem visita" refletem dados reais.
- MC-03: Clicar num item de qualquer lista leva ao cliente correto.

## DASH — Dashboard e Dashboard Executivo

- DASH-01: Dashboard mostra todos os KPIs gerais (clientes, receita, ticket médio, saudáveis, em risco, críticos).
- DASH-02: Gráfico de Distribuição do Farol renderiza corretamente.
- DASH-03: Gráfico de Distribuição do Health Score renderiza corretamente.
- DASH-04: Seção "Sinais de Risco" no Dashboard mostra os 5 KPIs corretos.
- DASH-05: Gráficos de Sinais de Risco por categoria e gravidade renderizam corretamente.
- DASH-06: Gráficos por Gerente de Contas e Responsável CS renderizam corretamente.
- DASH-07: Dashboard Executivo mostra KPIs de receita, estratégicos, receita em risco, críticos.
- DASH-08: Dashboard Executivo mostra os 4 KPIs de Sinais de Risco voltados à liderança.
- DASH-09: Gráfico de evolução mensal do Farol renderiza corretamente.
- DASH-10: Gráfico de saúde geral (Health Score) com média no centro renderiza corretamente.
- DASH-11: Ranking "Top 10 maiores clientes" e "Top 10 maiores riscos" corretos.
- DASH-12: Ranking "Clientes com mais sinais de risco ativos" correto.
- DASH-13: Botão Imprimir/PDF não gera erro.

## CART — Visão da Carteira

- CART-01: Tabela carrega todos os clientes ativos.
- CART-02: Busca por nome/gerente/responsável filtra corretamente.
- CART-03: Ordenação por coluna funciona (nome, valor, farol, health score).
- CART-04: Menu de Filtros aplica filtro de Farol/Segmento/Risco corretamente.
- CART-05: Menu de Colunas oculta/mostra colunas corretamente.
- CART-06: Coluna e indicador visual de Sinais de Risco (emoji) aparecem corretamente.
- CART-07: Exportação CSV gera arquivo válido.
- CART-08: Exportação Excel gera arquivo válido.
- CART-09: Botão "Novo Cliente" cria cliente e navega para o perfil dele.
- CART-10: Clique em qualquer linha abre o perfil do cliente correto.
- CART-11: Paginação funciona corretamente com diferentes tamanhos de página.

## CLI — Página do Cliente (10 abas)

- CLI-01: Cabeçalho mostra nome, segmento, farol, risco de churn, Health Score corretos.
- CLI-02: Destaque visual de Sinal de Risco ativo aparece no cabeçalho quando aplicável, e é clicável.
- CLI-03 (aba Resumo): descrição do cenário, insights automáticos e evolução mensal corretos.
- CLI-04 (aba Timeline): eventos do cliente aparecem em ordem cronológica, incluindo eventos de Sinal de Risco.
- CLI-05 (aba Visitas): criar, editar e excluir visita funcionam; lista atualiza imediatamente.
- CLI-06 (aba Plano de Ação): criar, editar, comentar e excluir plano funcionam.
- CLI-07 (aba SACs): criar, editar e excluir SAC funcionam; numeração gerada corretamente.
- CLI-08 (aba Sinais de Risco): criar, editar, encerrar e excluir sinal funcionam; validação de categoria "Outro" bloqueia sem descrição.
- CLI-09 (aba Anotações): criar e excluir anotação funcionam.
- CLI-10 (aba Documentos): criar e excluir documento (metadado) funcionam.
- CLI-11 (aba Histórico): todas as alterações de cadastro, snapshot e sub-coleções aparecem auditadas.
- CLI-12 (aba Indicadores): gráfico de radar (Health Score) e evolução mensal renderizam corretamente.
- CLI-13: Botão "Analisar Cliente" gera resumo executivo, pontos positivos/críticos e ações sugeridas.
- CLI-14: Botão "Editar cadastro" salva alterações e audita corretamente.

## VIS/SAC/PLA/RIS — Telas globais de sub-coleção

- VIS-01: Lista global de Visitas mostra todas as visitas da carteira.
- VIS-02: Criar visita a partir da lista global funciona e atualiza a lista sem reload manual.
- SAC-01: Lista global de SACs mostra KPIs e tabela corretos.
- SAC-02: Criar SAC a partir da lista global funciona e atualiza a lista.
- PLA-01: Lista global de Planos mostra KPIs e tabela corretos.
- PLA-02: Criar plano a partir da lista global funciona e atualiza a lista.
- RIS-01: Lista global de Sinais de Risco mostra KPIs e tabela corretos.
- RIS-02: Criar sinal a partir da lista global funciona e atualiza a lista.
- RIS-03: Categoria "Outro" desabilita o campo Tipo e exige descrição.
- RIS-04: Modal de encerramento (Resolvido / Encerrado sem ação) funciona.

## TL — Timeline global

- TL-01: Timeline global mostra eventos de todos os clientes em ordem cronológica.
- TL-02: Eventos de Sinal de Risco aparecem corretamente na timeline global.
- TL-03: Clicar num evento leva ao cliente correto.

## AG — Agenda

- AG-01: Aba "Hoje" mostra visitas do dia corretamente.
- AG-02: Aba "Esta semana" e "Este mês" mostram visitas futuras corretamente.
- AG-03: Aba "Próximas ações" agrupa clientes por próxima ação corretamente.
- AG-04: Aba "Revisão de riscos" mostra sinais com data de revisão vencida em destaque.
- AG-05: Aba "Clientes vencidos/atrasados" mostra sem contato, sem visita e planos vencidos corretamente.

## FAR — Farol da Carteira

- FAR-01: KPIs de melhoraram/pioraram/estáveis corretos.
- FAR-02: Gráfico de evolução mensal do farol (carteira completa) renderiza corretamente.
- FAR-03: Tabela comparativa mês a mês mostra farol de cada cliente corretamente.
- FAR-04: Busca e filtro por tendência funcionam.

## HS — Health Score

- HS-01: Ranking completo ordenado do menor para o maior score.
- HS-02: Componentes individuais (financeiro, SACs, visita, contato, plano) exibidos corretamente.
- HS-03: Botão "Ver pesos" navega para Configurações.

## INS — Insights

- INS-01: Insights do motor existente (Farol/Health/SACs/Visitas/Planos) aparecem corretamente.
- INS-02: Insights de Sinais de Risco aparecem mesclados corretamente, com badge de origem.
- INS-03: Filtro por severidade (Alta/Média/Positivos) funciona.
- INS-04: Aba "Sinais de Risco" filtra corretamente.
- INS-05: Clicar num insight leva ao cliente correto.

## REL — Relatórios

- REL-01: Cada um dos 12 relatórios gera resultado ao ser clicado.
- REL-02: Exportação CSV de um relatório gerado funciona.

## IMP — Importação

- IMP-01: Selecionar arquivo mostra nome do arquivo e preview com contagem correta.
- IMP-02: Processar importação sem conflitos gera resumo final correto.
- IMP-03: Conflito de identificação de cliente abre tela de comparação lado a lado antes de gravar.
- IMP-04: Resolução de conflito ("é este cliente") atualiza o cliente correto e grava alias.
- IMP-05: Resolução de conflito ("é um cliente novo") cria cliente sem gravar alias.
- IMP-06: Resolução de conflito ("decidir depois") não grava nada e reaparece na próxima importação.
- IMP-07: **Nenhuma duplicação de cliente ocorre** ao importar planilha com nomes divergentes (acento, truncamento, sigla com alias cadastrado).
- IMP-08: Reimportação atualiza cadastro de cliente já existente (valor mensal, gerente, etc.).
- IMP-09: Histórico de importações é atualizado corretamente.

## CFG — Configurações

- CFG-01: Pesos do Health Score — ajustar e salvar funciona; restaurar padrão funciona.
- CFG-02: Categorias e Domínios — adicionar/remover item funciona.
- CFG-03: Aliases de Clientes — cadastrar manualmente funciona e aparece na lista.
- CFG-04: Usuário — alterar nome reflete na saudação de "Meu Dia" e "Minha Carteira".
- CFG-05: Dados e Backup — exportar backup gera arquivo válido.
- CFG-06: Dados e Backup — restaurar backup funciona.
- CFG-07: "Restaurar dados originais da planilha" funciona com confirmação prévia.
- CFG-08: Segmento "Revelante" é exibido como "Relevante" em toda a interface, sem alterar o dado real.

## ARQ — Integridade arquitetural (Services)

- ARQ-01: Nenhuma tela acessa `localStorage` diretamente (só `DataService`).
- ARQ-02: `Storage` continua funcionando como fachada de compatibilidade, sem exceções.
- ARQ-03: Todos os Services de sub-coleção (Visita/SAC/Plano/Anotação/Documento/Risco) seguem o mesmo padrão de auditoria automática no histórico.
- ARQ-04: `MatchingService` e `AliasService` funcionam de forma independente do fluxo de importação (podem ser chamados isoladamente).

---

**Total de itens neste checklist: 108**
