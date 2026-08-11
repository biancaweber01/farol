# Relatório Final da Sprint — Farol v0.9.1 "Mecanismo de Seed Data"

**Status: ✅ CONCLUÍDA**

---

## 1. Objetivo da Sprint

Criar um mecanismo centralizado de carga inicial de dados padrão (Seed Data), corrigindo a lacuna real do Catálogo de Soluções (nascia com apenas 3 Serviços, sem nenhum Plugin ou Add-on padrão do ecossistema Lyceum), e preparando o mecanismo para futuras expansões (novos serviços, soluções, usuários e configurações padrão) — sem duplicar registros e preservando qualquer customização já feita pelo usuário.

## 2. Arquivos criados

| Arquivo | Conteúdo |
|---|---|
| `data/seed-defaults.js` | Dados puros dos itens padrão do produto (`window.SEED_DEFAULTS`) — 19 itens do Catálogo de Soluções nesta versão |
| `js/seed-data-service.js` | `SeedDataService` — mecanismo central de mesclagem |
| `RELEASE_NOTES_v0.9.1.md` | Notas de versão desta sprint |
| `RELATORIO_FINAL_SPRINT_v0.9.1.md` | Este documento |

## 3. Arquivos alterados

| Arquivo | Alteração |
|---|---|
| `js/data-service.js` | `DEFAULT_CONFIG.catalogoSolucoes` esvaziado (a lista hardcoded de 3 Serviços foi removida — `SeedDataService` é agora a única fonte de verdade); `_buildFromSeed()` e `_load()` passam a chamar `SeedDataService.aplicarTodos(config)`; `_persist()` explícito adicionado após a chamada em `_load()` |
| `index.html` | `data/seed-defaults.js` registrado junto a `data/seed.js`; `js/seed-data-service.js` registrado antes de `data-service.js` |
| `CHANGELOG.md` | Entrada completa da v0.9.1 |
| `ROADMAP.md` | v0.9.1 adicionada à tabela de referência e à seção de status; diagrama de arquitetura atualizado com `SeedDataService`; 2 novas limitações registradas |

**Arquivos não alterados nesta sprint** (confirmado): nenhuma tela, nenhum Service de domínio existente (`SolucaoService` continua com a mesma API), nenhuma regra de negócio de cliente/risco/visita/plano.

## 4. Serviços criados

**`SeedDataService`** — mecanismo central de mesclagem de dados padrão, com uma função pública de entrada (`aplicarTodos`) e a lógica de comparação por nome normalizado, documentado no próprio arquivo com o passo a passo para estender a novas categorias de Seed Data no futuro. Categoria conceitualmente distinta dos demais Services de domínio: roda dentro da inicialização do `DataService`, antes de qualquer tela existir — não é consumido por telas diretamente.

## 5. Funcionalidades implementadas

- Catálogo de Soluções nasce com 19 itens padrão (3 Serviços + 7 Plugins + 9 Add-ons) em qualquer instalação nova do Farol.
- Bancos já existentes recebem os itens novos automaticamente no próximo carregamento, sem exigir reset.
- Mecanismo de mesclagem que nunca duplica, nunca sobrescreve customização, e respeita remoção deliberada do usuário.

## 6. Integrações realizadas

Nenhuma integração entre módulos foi criada — esta sprint alterou exclusivamente o mecanismo de inicialização do `DataService`. A única "integração" é `SeedDataService` sendo chamado de dentro de `DataService`, nos dois pontos de construção/carregamento do banco.

## 7. Testes executados

### Testes funcionais individuais
- Banco novo: confirmado que o catálogo nasce com os 19 itens corretos, na ordem esperada (Serviços, Plugins, Add-ons), tanto via `Storage.getConfig()` quanto na tela real de Configurações (screenshot capturado e revisado).
- Banco já existente, simulando exatamente o cenário real de quem usou o sistema antes desta sprint (catálogo com só os 3 Serviços originais + 1 item customizado pelo usuário): testado com um **reload real da página** (não apenas leitura na mesma sessão, que poderia mascarar problemas de persistência) — confirmados os 16 itens novos adicionados, o item customizado preservado intacto, e a gravação em `localStorage` confirmada diretamente (lendo o blob bruto, não através de `Storage.getConfig()`, para eliminar qualquer dúvida sobre estado em memória vs. persistido).

### Bug real encontrado e corrigido durante os próprios testes desta sprint (documentado com transparência)
A primeira versão da lógica de mesclagem comparava apenas "este nome já existe no catálogo atual?" — sem registrar se o item já tinha sido introduzido pelo seed em algum momento anterior. Testando explicitamente o cenário de remoção (removi "PIX" via `SolucaoService.remover()`, recarreguei a página), descobri que o item reaparecia — violando diretamente a exigência do pedido de preservar customização do usuário (remoção é uma forma legítima de customização). Corrigido adicionando `config._seedAplicado`, um registro de nomes normalizados já introduzidos por este seed. Testado de novo após a correção: "PIX" removido permanece removido através de um reload real, enquanto os demais 18 itens do seed continuam presentes. Testado também que readicionar manualmente um item previamente removido funciona normalmente, sem duplicar.

### Investigação de falso negativo do próprio script de teste (documentado com transparência, mesmo padrão de sprints anteriores)
Durante a bateria de regressão, um teste que verificava "a aba Catálogo mostra 19 itens" falhou. Investigado: o teste clicava em todas as 7 abas de Configurações em sequência e só then verificava o conteúdo da página — mas a última aba clicada no loop era "Sobre", não "Catálogo", então o teste estava, na prática, verificando o conteúdo da aba errada. Reproduzido isoladamente (clicando apenas em "Catálogo" por último) e confirmado que a tela mostra os 19 itens corretamente. Não era um bug do sistema.

## 8. Resultado da bateria de regressão

```
17 rotas navegadas sem erro
7 abas de Configurações sem erro
Catálogo de Soluções nasce com 19 itens (confirmado em Storage e na tela real)
10 abas do perfil do cliente sem erro
Central de Informações presente
Modal "Gerenciar Soluções" funciona com o catálogo completo
Cliente novo aceita sinal de risco sem erro (regressão crítica)
Matching de importação (Beneficência/CPV) continua resolvendo automaticamente
SolucaoService reflete corretamente o catálogo ampliado (3 serviços, 16 soluções de produto)
Menu mobile (corrigido na v0.9.0) continua funcional
Modo escuro

RESULTADO: 14/14 testes passaram — 0 erros de console
```

**Nenhum erro de console foi observado em nenhuma execução desta sprint.**

## 9. Limitações conhecidas

- **Usuários e configurações padrão não foram migrados para este mecanismo** — o escopo desta sprint foi restrito ao Catálogo de Soluções, por pedido explícito. `SEED_USUARIOS` e `DEFAULT_CONFIG` continuam em `data-service.js`. O mecanismo já está desenhado para receber essas categorias sem exigir mudança na chamada feita pelo `DataService`.
- **A categoria "Macrofuncionalidade" não recebeu item padrão nenhum** — o pedido original só especificou itens para Serviço, Plugin e Add-on.
- **`config._seedAplicado` cresce a cada nova categoria de seed futura** — impacto de tamanho esperado como mínimo, mas vale reavaliar se o número de categorias crescer muito.
- Todas as limitações registradas em sprints anteriores permanecem válidas — consulte `ROADMAP.md` para o histórico completo.

## 10. Próximos passos recomendados

1. **Avaliar migrar `SEED_USUARIOS` e as configurações padrão de `DEFAULT_CONFIG`** (pesos do Health Score, domínios) para o `SeedDataService`, seguindo o mesmo padrão de mesclagem já validado nesta sprint.
2. **Popular a categoria "Macrofuncionalidade"** com itens reais do produto, se fizer sentido de negócio.
3. **Seguir para a v0.11.0 (Relacionamento) com confiança** — esta sprint não alterou nenhuma regra de negócio de domínio, apenas o mecanismo de inicialização.

---

**Documentação desta sprint:**
- `CHANGELOG.md` — histórico técnico completo
- `ROADMAP.md` — status atualizado, diagrama de arquitetura com `SeedDataService`
- `RELEASE_NOTES_v0.9.1.md` — novidades em linguagem orientada ao usuário final
- Este documento (`RELATORIO_FINAL_SPRINT_v0.9.1.md`) — visão consolidada para quem aprova o fechamento

**Entrega:** `farol-v0.9.1.zip`, a ser testado a partir de extração limpa e independente antes do fechamento oficial desta sprint.
