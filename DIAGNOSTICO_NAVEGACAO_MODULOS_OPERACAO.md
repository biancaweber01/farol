# Diagnóstico + Plano — Navegação Consistente dos Módulos de Operação

**Status: 🔲 AGUARDANDO APROVAÇÃO — nenhuma alteração de código foi feita para produzir este documento (Skill `farol-dev`: mudança que toca múltiplos módulos exige diagnóstico e plano por escrito antes de codificar). Nenhum ZIP foi gerado nesta etapa.**

**Escopo confirmado**: apenas a navegação de clique-para-abrir dos 5 módulos listados (Plano de Ação, Visitas, SACs, Sinais de Risco, Agenda). A implementação anterior do Plano de Ação (Título/Origem/Tópicos/`categoriasArea`) não foi tocada nem revisitada nesta investigação.

---

## 1. Como cada módulo navega hoje (confirmado por leitura de código, não por semelhança assumida)

Investiguei os 5 módulos individualmente, e todos compartilham **exatamente o mesmo padrão e a mesma limitação**:

| Módulo | Linha/arquivo | O que o clique faz hoje |
|---|---|---|
| Plano de Ação (lista global) | `js/planos.js:54` | `App.goToCliente(clienteId, 'planos')` |
| Visitas (lista global) | `js/visitas.js:40` | `App.goToCliente(clienteId, 'visitas')` |
| SACs (lista global) | `js/sacs.js:47` | `App.goToCliente(clienteId, 'sacs')` |
| Sinais de Risco (lista global) | `js/riscos.js:53` | `App.goToCliente(clienteId, 'riscos')` |
| Agenda (visitas do dia, planos vencidos) | `js/agenda.js:66` | `App.goToCliente(clienteId, tab)` |

**O que acontece de fato**: cada clique navega corretamente até a **aba certa** da Página do Cliente — mas nenhum abre, destaca ou rola até o **item específico** que foi clicado. Se um cliente tem 8 visitas e o usuário clica na visita de 06/04, ele chega na aba "Visitas" vendo a lista inteira, sem nenhuma indicação de qual das 8 era a clicada.

## 2. Causa raiz — uma cadeia de 5 funções que descarta o dado extra, não um problema isolado por módulo

Rastreei o caminho completo de um clique até a tela final, e a limitação está distribuída em 3 pontos da mesma cadeia, repetidos para os 4 módulos (Agenda reaproveita a mesma cadeia):

```
1. Utils.qsa('tr[data-goto]')...    → data-goto só carrega o clienteId, nunca o itemId
2. App.goToCliente(id, tab)          → aceita só (id, tab) — sem 3º parâmetro
3. navigate('cliente', {id, tab})    → params só tem {id, tab}
4. renderRoute → Clientes.renderPerfil(content, currentParams.id, currentParams.tab)
                                      → só repassa id e tab
5. Cada `case` do switch em renderPerfil:
     Planos.renderCliente(container, cliente)     ← SEM 3º argumento
     Visitas.renderCliente(container, cliente)    ← SEM 3º argumento
     Sacs.renderCliente(container, cliente)       ← SEM 3º argumento
     Riscos.renderCliente(container, cliente)     ← SEM 3º argumento
```

Confirmado em `js/app.js` (`goToCliente`, `navigate`, `renderRoute`) e `js/clientes.js` (`renderPerfil`, linhas 520-523): em nenhum desses 5 pontos existe hoje um parâmetro para "qual item abrir dentro da aba". Criar esse comportamento exige estender essa cadeia inteira de forma consistente — não é um ajuste isolado em cada tela.

## 3. O que já existe e pode ser reaproveitado sem criar nada novo

Este é o achado mais importante para a proposta de menor alteração: **a lógica de "abrir o item certo" já existe** em cada módulo — é exatamente a função que o botão de editar já usa:
- `abrirModalPlano(cliente, plano)` — já abre o modal do plano exato.
- `abrirModalVisita(cliente, visita)` — mesmo padrão (a confirmar nome exato na implementação).
- `abrirModalSac(cliente, sac)` — idem.
- `abrirModalRisco(cliente, sinal)` — idem.

E os dados de origem já carregam o `id` do item exato: `v.id` (visita), `p.id` (plano), já presentes nos objetos usados para montar cada linha/card das listas — só não são incluídos no atributo `data-goto` hoje.

**Conclusão**: não é necessário inventar nenhuma função de "abrir item" nova. É necessário apenas *carregar* o `itemId` junto do `clienteId`/`tab` através da cadeia já existente, e, no destino, chamar a função de abertura que já existe, automaticamente, quando esse `itemId` estiver presente.

## 4. Proposta de menor alteração arquitetural consistente

### 4.1 Estender a cadeia de navegação com um 4º parâmetro opcional, `itemId`
```
App.goToCliente(id, tab, itemId)          // novo 3º parâmetro, opcional
  → navigate('cliente', { id, tab, itemId })
    → renderRoute → Clientes.renderPerfil(content, id, tab, itemId)
      → case 'planos':  Planos.renderCliente(container, cliente, itemId)
      → case 'visitas': Visitas.renderCliente(container, cliente, itemId)
      → case 'sacs':    Sacs.renderCliente(container, cliente, itemId)
      → case 'riscos':  Riscos.renderCliente(container, cliente, itemId)
```
Como o parâmetro é opcional em cada nível (`undefined` quando não informado), **nenhuma chamada já existente precisa ser alterada** — todo lugar que já chama `goToCliente(id, tab)` sem o 3º argumento continua funcionando exatamente como hoje.

### 4.2 Em cada `renderCliente`, abrir automaticamente o item quando `itemId` for informado
Dentro de `Planos.renderCliente`, `Visitas.renderCliente`, `Sacs.renderCliente`, `Riscos.renderCliente`: depois de renderizar a lista normalmente, se `itemId` foi passado e corresponde a um item existente, chamar a mesma função de edição que o botão de editar já usa (`abrirModalPlano`, etc.) — abrindo o modal automaticamente ao chegar na tela. Isso reaproveita 100% da lógica de exibição de detalhe que já existe, sem duplicar nada.

**Alternativa considerada e descartada**: destacar/rolar até o card na lista, sem abrir modal. Descartada porque exigiria adicionar `id` a cada card (`id="plano-${p.id}"`) e lógica de scroll+highlight nova em 4 lugares — mais código novo do que reaproveitar o modal de edição que já existe e já mostra todos os detalhes do item.

### 4.3 Atualizar os 5 pontos de origem do clique para carregar o `itemId`
- `js/planos.js:54` — `data-goto="${p.clienteId}"` ganha `data-item="${p.id}"`; listener passa a chamar `App.goToCliente(tr.dataset.goto, 'planos', tr.dataset.item)`.
- `js/visitas.js:40` — mesmo padrão, com `v.id`.
- `js/sacs.js:47` — mesmo padrão, com `s.id`.
- `js/riscos.js:53` — mesmo padrão, com `s.id`.
- `js/agenda.js:66` — o listener genérico já lê `data-tab`; passa a ler também `data-item` quando presente. Os 2 blocos relevantes (visitas do dia, planos vencidos) recebem o atributo `data-item` com o `id` que já está disponível no objeto (`v.id`, `p.id`) — os outros 2 blocos (Próximas Ações, Sem contato/Sem visita) não são alterados, porque não se referem a um item específico, apenas ao cliente.

### 4.4 Fora do escopo desta correção (confirmado, não afeta a proposta)
- Tópicos individuais de um Plano de Ação não têm navegação própria fora da Página do Cliente hoje, e o pedido não menciona isso — nenhuma alteração nos tópicos.
- Nenhuma alteração em Health Score, Dashboard, Timeline, Insights ou qualquer outro módulo — eles não têm hoje um "clique para abrir item" equivalente sendo reportado como problema.
- Nenhuma alteração na implementação já validada e entregue do Plano de Ação (Título/Origem/`categoriasArea`).

## 5. Riscos e efeitos colaterais identificados

| Risco | Mitigação |
|---|---|
| `itemId` apontar para um item já excluído entre o momento da lista global e o clique (dado obsoleto) | Cada `renderCliente` só abre o modal se encontrar o item pelo `id` na lista atual; se não encontrar, renderiza normalmente sem erro, sem tentar abrir nada |
| Duplicar a lógica de "achar item por id" em 4 arquivos diferentes | Cada módulo já teria essa busca por `id` na função de editar existente (`find(x => x.id === ...)`) — reaproveitada, não duplicada |
| Quebrar o comportamento atual de quem já usa `goToCliente(id, tab)` sem o novo parâmetro (menu, badges de risco, etc.) | Parâmetro é opcional em toda a cadeia; nenhuma chamada existente muda de comportamento |
| Abrir automaticamente um modal de edição ao entrar na tela pode ser inesperado se o usuário só queria "ver a lista" | Comportamento só é acionado quando a navegação vem explicitamente de um clique em item específico (as 5 origens listadas) — navegação normal pela sidebar (`goToCliente(id, 'planos')` sem item) continua mostrando só a lista, sem abrir nada |

## 6. Validação planejada após aprovação

- Testar, para cada um dos 5 módulos: clicar num item na lista global, confirmar que a Página do Cliente abre já com o modal do item correto (não apenas a aba certa).
- Testar clicar em um item de cliente diferente em sequência, confirmando que o item certo abre a cada vez (não fica "travado" no primeiro clicado).
- Testar navegação normal pela sidebar (sem item específico) continua mostrando só a lista, sem nenhum modal abrindo sozinho.
- Testar Agenda especificamente nos 2 blocos afetados (visitas do dia, planos vencidos).
- Regressão das 17 rotas e do fluxo de matching/importação, por disciplina, já que a alteração toca em `App.goToCliente`/`renderRoute`/`renderPerfil`, usados em todo o sistema.

---

Aguardo sua aprovação (ou ajustes) antes de qualquer implementação.
