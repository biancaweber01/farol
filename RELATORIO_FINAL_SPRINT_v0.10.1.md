# Relatório Final da Sprint — Farol v0.10.1 "Auditoria Completa / Regressão Sistêmica"

**Status: ✅ CONCLUÍDA**

---

## 1. Objetivo da Sprint

Esta sprint não adicionou funcionalidades novas. O objetivo foi auditar sistematicamente **tudo que foi entregue nas versões v0.5.0 a v0.10.0** — arquitetura de Services, correção de duplicação de clientes na importação, "Meu Dia"/Feed Inteligente, e o módulo completo de Sinais de Risco — com evidência real de teste (nunca apenas leitura de código), documentar os resultados numa matriz de rastreabilidade, e corrigir apenas o que a auditoria de fato confirmasse como problema real.

Metodologia seguida, na ordem: (1) análise da estrutura real do código, (2) checklist funcional extraído dessa análise, (3) execução real de cada item, (4) matriz de rastreabilidade consolidando os resultados, (5) correção do que foi confirmado como achado real, (6) nova bateria de regressão, (7) este relatório.

## 2. Arquivos criados

| Arquivo | Conteúdo |
|---|---|
| `CHECKLIST_FUNCIONAL_v0.10.1.md` | 108 itens de verificação, extraídos da estrutura real do código (rotas do roteador, abas da Página do Cliente, Services existentes) |
| `MATRIZ_RASTREABILIDADE_v0.10.1.md` | Resultado de cada um dos 108 itens, com evidência (dados reais injetados, HTML renderizado inspecionado, downloads confirmados) |
| `RELATORIO_FINAL_SPRINT_v0.10.1.md` | Este documento |

## 3. Arquivos alterados

| Arquivo | Alteração |
|---|---|
| `js/clientes.js` | Nomes de arquivo de exportação da Carteira corrigidos: `carteira_cs_lyceum.csv`/`.xlsx` → `carteira_farol.csv`/`.xlsx` |
| `CHANGELOG.md` | Entrada completa da v0.10.1 |
| `ROADMAP.md` | Status da sprint e melhoria registrada (item resolvido) |

**Nenhum outro arquivo foi alterado.** Esta é, por definição, uma sprint de validação — confirmado que nenhuma regra de negócio, Service, modelo de dados ou fluxo de tela precisou de correção além do nome de arquivo acima.

## 4. Serviços criados

**Nenhum.** Esta sprint não introduziu Services novos — objetivo era validar os já existentes (`ClienteService`, `VisitaService`, `SacService`, `PlanoService`, `AnotacaoService`, `DocumentoService`, `ConfiguracoesService`, `AliasService`, `MatchingService`, `FeedService`, `RiscoService`, `DashboardRiscoService`, `InsightRiscoService`), todos confirmados operacionais nesta auditoria.

## 5. Integrações realizadas

**Nenhuma integração nova.** As integrações entre módulos (Sinais de Risco ↔ Timeline/Feed/Dashboard/Insights/Agenda/Busca Global, criadas na v0.10.0) foram **revalidadas**, não recriadas — todas confirmadas funcionando corretamente nesta auditoria.

## 6. Funcionalidades implementadas

Nenhuma funcionalidade nova. A única alteração de comportamento visível ao usuário é cosmética: os arquivos exportados pela Visão da Carteira agora se chamam `carteira_farol.csv`/`.xlsx` em vez de `carteira_cs_lyceum.csv`/`.xlsx`.

## 7. Testes executados

### Metodologia
Todos os 108 itens do checklist foram executados com **evidência real**, não inferência:
- Testes de UI via Playwright (clique, preenchimento de formulário, verificação de conteúdo renderizado).
- Dados reais injetados via console do navegador quando o cenário exigia um estado específico (ex: cliente com sinal de risco crítico, farol alterado entre dois meses, plano vencido).
- Verificação de downloads reais (CSV, Excel, backup JSON).
- Inspeção do HTML renderizado, não apenas presença/ausência de erro.

### Cobertura por módulo

| Bloco | Itens | Resultado |
|---|---|---|
| NAV — Navegação e Shell | 12 | 12/12 ✅ |
| MD — Meu Dia / Feed Inteligente | 12 | 12/12 ✅ |
| MC — Minha Carteira | 3 | 3/3 ✅ |
| DASH — Dashboard e Dashboard Executivo | 13 | 13/13 ✅ |
| CART — Visão da Carteira | 11 | 11/11 ✅ (1 achado documentado) |
| CLI — Página do Cliente (10 abas) | 14 | 14/14 ✅ |
| VIS/SAC/PLA/RIS — Telas globais | 10 | 10/10 ✅ |
| TL — Timeline global | 3 | 3/3 ✅ |
| AG — Agenda | 5 | 5/5 ✅ |
| FAR — Farol da Carteira | 4 | 4/4 ✅ |
| HS — Health Score | 3 | 3/3 ✅ |
| INS — Insights | 5 | 5/5 ✅ |
| REL — Relatórios | 2 | 2/2 ✅ |
| IMP — Importação | 9 | 9/9 ✅ |
| CFG — Configurações | 8 | 8/8 ✅ |
| ARQ — Integridade arquitetural | 4 | 4/4 ✅ |
| **Total** | **108** | **108/108 ✅** |

Detalhamento completo, item a item, em `MATRIZ_RASTREABILIDADE_v0.10.1.md`.

### Investigações de anomalia (documentadas com transparência)

Três itens reportaram falha na primeira execução do teste automatizado. Todos foram investigados isoladamente antes de qualquer conclusão, seguindo a mesma prática de transparência já usada no fechamento da v0.10.0:

1. **CART-06** (indicador de sinal de risco na Carteira): reproduzi a sequência exata do teste três vezes de forma isolada. Nas três, o indicador estava presente no HTML renderizado. Concluído como falha intermitente do próprio script (timing entre passos do Playwright), não do sistema.
2. **IMP-03** (conflito de importação): o par de nomes usado no primeiro teste ("Cetrus Sanare Grupo Medico" vs. "Cetrus Sanare Grupo") é, na verdade, um match automático correto por prefixo — 85% de confiança, acima do limiar automático. Não deveria gerar conflito, e não gerou. Calibração incorreta do cenário de teste, não bug. Refeito com um caso de ambiguidade genuína (dois candidatos com score empatado): conflito gerado corretamente.
3. **IMP-06** ("decidir depois" na importação): a primeira tentativa reaproveitou uma base onde o cliente do teste já tinha sido criado por um caso anterior na mesma sessão, então a reimportação corretamente não gerou conflito de novo. Refeito com base isolada: confirmado que "decidir depois" não grava nada e o conflito reaparece identicamente na reimportação seguinte.

Em nenhum dos três casos o sistema estava incorreto — os três foram confirmados corretos após a investigação.

## 8. Resultado da bateria de regressão

### Execução após a correção do achado real
```
17 rotas navegadas sem erro
10 abas do perfil do cliente sem erro
Exportação CSV com nome corrigido (carteira_farol.csv)
Visita criada via lista global (regressão)
Modo escuro funcional

RESULTADO: 5/5 testes passaram — 0 erros de console
```

### Revalidação explícita dos dois bugs mais críticos de sprints anteriores
- **Duplicação de clientes na importação** (corrigido originalmente na correção crítica de matching, anterior ao versionamento formal): reimportada a planilha exata do bug original (Beneficência Portuguesa com acento, CPV truncado, Cesar truncado) — resultado **67 → 67 clientes**, sem duplicação, valores atualizados corretamente nos três casos.
- **Detector de "sem visita" no Feed Inteligente** (corrigido na v0.6.0/"Meu Dia"): confirmado que clientes nunca visitados continuam gerando evento no feed (7 eventos gerados na base seed, nenhum omitido).

**Nenhum erro de console foi observado em nenhuma execução desta sprint.**

## 9. Limitações conhecidas

Nenhuma limitação nova foi introduzida por esta sprint (nenhuma funcionalidade nova = nenhuma limitação nova). Todas as limitações já registradas em sprints anteriores permanecem válidas e foram revisadas nesta auditoria sem necessidade de atualização:
- Ausência de integração com Oportunidades CS (módulo inexistente, planejado como v0.15.0 — renumerado após esta auditoria; ver `ROADMAP.md`).
- Aproximação no cálculo de tempo médio de resolução de Sinais de Risco (usa `criadoEm`, não um timestamp dedicado de resolução).
- Ausência de filtro rápido de "sinal de risco ativo" na Visão da Carteira.
- Base de demonstração com poucas interações registradas (visitas/SACs/planos), devido aos múltiplos resets durante o desenvolvimento.

Consulte `ROADMAP.md` para o detalhamento completo de todas as limitações e melhorias identificadas ao longo do projeto.

## 10. Próximos passos recomendados

1. **Seguir para a próxima sprint priorizada com confiança**: esta auditoria confirma que a base construída até a v0.10.0 (Sinais de Risco) está estável, sem regressões, e pronta para receber novas funcionalidades. (Nota: à época deste relatório, Oportunidades CS estava reservada como v0.9.0; foi posteriormente renumerada para v0.15.0 — ver `ROADMAP.md`.)
2. **Considerar popular a base de demonstração** com visitas, SACs e planos de ação reais antes da próxima demonstração para gestores — recomendação já registrada desde a v0.5.0 e ainda pendente.
3. **Avaliar a priorização do módulo de Oportunidades CS**, hoje a principal dependência pendente, mencionada em duas sprints anteriores ("Meu Dia" e "Sinais de Risco").
4. **Se times de QA ou desenvolvimento futuros reutilizarem `CHECKLIST_FUNCIONAL_v0.10.1.md`**: os 108 itens continuam válidos como checklist de regressão para qualquer sprint futura que toque nos módulos já existentes — recomenda-se reexecutá-lo a cada sprint significativa, não apenas nesta auditoria pontual.

---

**Documentação desta sprint:**
- `CHECKLIST_FUNCIONAL_v0.10.1.md` — os 108 itens verificados
- `MATRIZ_RASTREABILIDADE_v0.10.1.md` — resultado detalhado de cada item
- `CHANGELOG.md` — entrada técnica completa desta sprint
- `ROADMAP.md` — status atualizado
- Este documento (`RELATORIO_FINAL_SPRINT_v0.10.1.md`) — visão consolidada para quem aprova o fechamento

**Entrega:** `farol-v0.10.1.zip`, testado a partir de extração limpa e independente, 0 erros de console, os 108 itens do checklist confirmados operacionais.
