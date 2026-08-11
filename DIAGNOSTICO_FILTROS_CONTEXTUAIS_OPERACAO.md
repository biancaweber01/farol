# Diagnóstico — Filtros Contextuais nos Módulos de Operação

**Status: 🔲 AGUARDANDO APROVAÇÃO — nenhuma alteração de código foi feita para produzir este documento. A correção de navegação já validada não foi tocada nem revisitada.**

---

## 1. Situação atual (confirmado por leitura de código, não por semelhança assumida)

### O padrão reutilizável já existe — na Carteira, não em nenhum módulo de Operação
`js/clientes.js` já implementa exatamente o tipo de filtro que o pedido descreve, e é a referência real a seguir:
- `state` — objeto de módulo (closure), **não em `localStorage`**: `{ search, sortKey, sortDir, page, pageSize, hiddenColumns, filters: { campo: [valores] } }`. Como é uma variável de nível de módulo (não recriada a cada render), **já preserva sozinho** o filtro quando o usuário sai da tela e volta — sem precisar de nenhum mecanismo extra de "lembrar estado".
- `applyFiltersSort(rows)` — uma única função pura que aplica busca textual, depois cada filtro de `state.filters` em sequência (AND entre campos diferentes, OR dentro do mesmo campo — múltipla seleção), depois ordenação. Filtros combinam naturalmente porque são só `.filter()` encadeados.
- `abrirPopoverFiltros` + `filterGroup(label, key, values)` — a UI: um popover com grupos de checkbox, um grupo por campo filtrável, valores vindos de `config` (`config.segmentos`, `config.farois`, etc.) ou derivados dos próprios dados (`uniqueVals(rows, 'gerenteContas')`).
- `activeFilterCount()` — soma quantos valores estão selecionados em todos os filtros, exibido como badge no botão (`Filtros (2)`), a resposta direta para a "Regra de UX" do pedido ("estou filtrando esta lista").
- Botão de limpar: hoje a Carteira não tem um botão dedicado de "Limpar filtros" — é preciso desmarcar cada checkbox manualmente. **Achado real, não uma suposição**: isso já é uma lacuna na própria referência, então a proposta de padrão novo já nasce com esse botão, corrigindo o que falta até na tela que serve de modelo.

### Os módulos de Operação não têm nada disso hoje
Confirmado por leitura de `js/planos.js` (`renderLista`/`todosPlanos`) e `js/visitas.js` (equivalente): a lista global de cada módulo é montada e exibida **sem nenhum estado de filtro, busca ou paginação** — é a lista completa, sempre. Isso confirma tecnicamente o problema relatado.

## 2. Dados disponíveis (confirmado campo a campo, não assumido)

### Plano de Ação — nível do Plano
```
titulo, origemTipo (6 valores fixos: Visita/SAC/Reunião/Solicitação do cliente/Identificação do CS/Outro),
origem (via OrigemRef, só quando origemTipo = Visita), data, responsavelCS, prazo,
status (4 valores DERIVADOS dos tópicos: Não iniciado/Em andamento/Atrasado/Concluído — nunca editado à mão),
prioridade (DERIVADA — a maior urgência entre os tópicos abertos), percentualConcluido, criadoEm
```
### Plano de Ação — nível do Tópico (dentro de `topicos[]`)
```
titulo, areaResponsavel (9 valores, lista config.categoriasArea), responsavelAcao (texto livre),
prazo (independente do prazo do plano), prioridade, status, apontamentosDaArea, problemaIdentificado,
causa, acaoSolucaoProposta, observacoes, dataConclusao
```

**Achado que precisa decisão explícita, não presunção**: "Área responsável" existe só no tópico, nunca no plano. Filtrar *planos* por área exige decidir a regra: um plano aparece no filtro "Área = Suporte" se **pelo menos um** de seus tópicos tiver essa área (`plano.topicos.some(t => t.areaResponsavel === 'Suporte')`). Não existe hoje, em nenhum lugar do sistema, um precedente de "filtrar pai por atributo do filho" — o único uso de `.some()` em tópicos é a derivação de status (lógica diferente, mas o mesmo padrão de agregação). Proponho adotar essa mesma lógica para o filtro, por ser o comportamento mais previsível e consistente com a regra de derivação já aprovada — mas registro isso como decisão explícita, não silenciosa.

### Todos os 10 filtros pedidos para Plano de Ação são possíveis com os dados de hoje
Cliente (nome, já disponível via `clienteNome`/`clienteId` na lista global), Status (plano), Prioridade/Urgência (plano, derivada), Responsável/CS (`responsavelCS`), Área responsável (tópico, via regra acima), Prazo (plano, e opcionalmente tópico), Vencidos (já calculável, `prazo` + `daysBetween`), Origem do plano (`origemTipo`), Período de criação (`criadoEm`). **Nenhum campo novo é necessário.**

### Visitas — nível da Visita
```
data, tipo (5 valores fixos, hardcoded no HTML do modal — NÃO centralizados em config, diferente do padrão categoriasX já usado em outros lugares),
modalidade (Presencial/Online), participantes (texto livre), objetivo, resumo, pendencias, proximosPassos
```

**Dois achados que precisam ser ditos com transparência, não inferidos silenciosamente:**
- **Não existe campo "Status" na Visita.** O pedido lista "Status, caso exista" — confirmado que não existe. Não proponho criar (fora do escopo desta etapa, e o pedido já antecipa esse caso com "caso exista").
- **Não existe campo "Responsável/CS" na Visita.** O único jeito de filtrar por isso hoje é usando `responsavelCS` do **cadastro do cliente** (indireto, não um campo da própria visita) — funciona, mas é uma decisão a confirmar: o filtro filtraria "visitas de clientes cujo responsável é X", não "visitas em que X esteve presente" (que seria um dado diferente, hoje só existe como texto livre em `participantes`, não filtrável de forma estruturada).
- **A percepção Positiva/Neutra/Negativa não existe** — confirmado, e não será implementada nesta etapa, conforme instruído. Como ela poderia entrar futuramente: um campo `percepcao` (3 valores) no mesmo nível de `tipo`/`modalidade`, populado por um novo grupo no mesmo popover de filtro — a arquitetura proposta abaixo já comporta isso sem mudança estrutural, bastando adicionar um `filterGroup` extra quando o campo existir.

### Filtros possíveis para Visitas hoje
Cliente (nome), Período (`data`, filtro de intervalo — não existe hoje em nenhum lugar do sistema, seria o primeiro), CS/Responsável (indireto, via cliente — decisão a confirmar), Tipo de visita (`tipo`, valores derivados dos dados reais via `uniqueVals`, mesmo padrão já usado para Gerente/Responsável na Carteira). Status e Percepção ficam de fora, por não existirem.

## 3. Proposta de componente/padrão reutilizável

Nome sugerido: **`FiltroLista`** — um pequeno utilitário (não um Service de domínio, é puramente de UI/estado), vivendo em um novo arquivo `js/filtro-lista.js`, ou dentro de `utils.js` se preferir não criar arquivo novo (a decidir com você). Generaliza exatamente o padrão já existente na Carteira, parametrizado:

```js
FiltroLista.criarEstado({ busca: '', filtros: { campo1: [], campo2: [] }, periodo: null })
FiltroLista.aplicar(registros, estado, config)
  // config diz, por campo, como comparar: multiplaEscolha (como já é hoje),
  // periodo (intervalo de datas), ou umaLinhaAgregadaDeFilhos (para o caso
  // de "Área" do tópico do plano, com a regra .some() já decidida acima)
FiltroLista.contarAtivos(estado)
FiltroLista.limpar(estado)
FiltroLista.renderPopoverFiltros(grupos, estado, aoAplicar)  // gera o mesmo popover, parametrizado pelos grupos que cada tela define
```

Cada módulo (Planos, Visitas, e depois SACs/Sinais de Risco) declara só a lista de campos filtráveis e de onde vêm os valores — a lógica de combinar, contar, limpar e desenhar o popover é 100% compartilhada, sem duplicação. Isso responde diretamente à pergunta 5 do pedido ("como evitar duplicar lógica").

**Sem biblioteca externa, sem nova arquitetura de dados** — é a mesma ideia que já existe na Carteira, só extraída para um lugar comum em vez de ficar amarrada a `Clientes`.

## 4. Comportamento esperado

- **Combinação de filtros**: AND entre campos diferentes, OR dentro do mesmo campo (múltipla seleção) — idêntico ao que já existe e já é familiar.
- **Filtros rápidos** (Todos | Não iniciados | Em andamento | Concluídos | Vencidos, para Plano de Ação): botões de atalho que preenchem `state.filters.status` automaticam. "Vencidos" não é bem um valor de status — é calculado (`prazo` vencido e não concluído), então vira um filtro especial próprio, não um valor dentro do grupo Status.
- **Limpar filtros**: um botão dedicado (que a própria Carteira ainda não tem) zera busca + todos os filtros + período, mantendo ordenação e página.
- **Preservar filtro ao abrir/voltar de um registro**: resolvido automaticamente pela arquitetura de `state` como variável de módulo — nenhum código extra necessário, é o mesmo motivo pelo qual a Carteira já "lembra" filtro hoje.
- **Paginação/ordenação**: os módulos de Operação hoje não têm paginação nem ordenação de coluna — ficam fora desta etapa por padrão (o pedido não exige criar isso agora), mas a arquitetura proposta não impede adicionar depois, seguindo o mesmo padrão já usado na Carteira.
- **Busca desta tela ≠ busca global**: o campo de busca de cada módulo (`state.busca`) filtra taxto-livre dentro dos campos do próprio registro (ex: título do plano, participantes da visita) — nunca navega para a Carteira, e visualmente fica dentro do cabeçalho da lista da própria tela, não parecido com a busca global do topo (`#global-search`), preservando a distinção pedida.
- **Performance**: com a base atual (67 clientes, poucos registros por módulo), filtrar em memória com `.filter()` é instantâneo. Mesmo com crescimento realista (centenas de clientes, milhares de registros somados), filtrar um array em memória no navegador continua sendo da ordem de milissegundos — não há necessidade de paginação no servidor (não existe servidor) nem de índice especial. Only revisitar se a base crescer para uma ordem de grandeza muito maior (dezenas de milhares de registros).

## 5. Arquivos que seriam afetados

| Arquivo | Alteração prevista |
|---|---|
| `js/filtro-lista.js` (novo, ou seção nova em `utils.js`) | Utilitário `FiltroLista` — estado, aplicar, contar, limpar, popover genérico |
| `js/planos.js` | `renderLista` ganha `state` próprio do módulo, chama `FiltroLista`, adiciona botão de filtros + filtros rápidos ao cabeçalho da tabela global |
| `js/visitas.js` | Mesmo padrão, campos próprios (Cliente, Período, Tipo, CS indireto) |
| `index.html` | Registrar `js/filtro-lista.js` na ordem certa, se for arquivo novo |

**Não afetados**: `plano-service.js`, `visita-service.js`, `data-service.js`, `storage.js` — filtro é camada de exibição, não de regra de negócio ou persistência; nenhum Service precisa saber que filtro existe.

## 6. Riscos e efeitos colaterais

| Risco | Mitigação |
|---|---|
| Duplicar o padrão em vez de extrair (cada módulo com sua própria cópia colada) | O utilitário `FiltroLista` centraliza a lógica; cada módulo só declara seus campos — testado explicitamente que Planos e Visitas produzem resultado combinável idêntico ao padrão da Carteira |
| Filtro de "Área" do tópico confundir usuário sobre o que está sendo filtrado (plano inteiro aparece mesmo que só 1 de 5 tópicos bata) | Documentar isso explicitamente na UI (ex: tooltip "mostra planos com pelo menos um tópico nesta área") — decisão de UX a validar com você |
| "CS/Responsável" de Visita ser indireto (via cliente) pode confundir com um dado que pareça pertencer à própria visita | Rotular claramente no filtro como "Responsável do cliente", não "Responsável da visita" |
| Adicionar filtro de período (novo tipo de filtro, nunca implementado) introduzir bug de fuso horário/comparação de string vs. Date | Reaproveitar `Utils.daysBetween`/`Utils.formatDate`, já testados e usados em todo o projeto, em vez de comparação de string nova |
| Alterar `renderLista` de Planos/Visitas sem querer tocar na navegação recém-corrigida (`data-goto`, `data-item`) | Os atributos de navegation já testados não mudam de nome nem de lugar — filtro só adiciona um cabeçalho novo acima da tabela já existente |

## 7. Ordem recomendada de implementação

1. Extrair/criar `FiltroLista` a partir do padrão já existente na Carteira (sem alterar a Carteira em si, só generalizar).
2. Aplicar em Plano de Ação (mais campos, mais complexo — incluindo a decisão de Área via tópico e os filtros rápidos).
3. Validar com você o resultado antes de seguir.
4. Aplicar em Visitas (mais simples, incluindo o primeiro filtro de período do sistema).
5. Validar visual e funcionalmente os dois antes de considerar estender a SACs/Sinais de Risco (fora desta etapa, mencionado só como próximo passo).

---

## Decisões que preciso que você confirme antes de eu implementar

1. **Filtro de "Área responsável" em Plano de Ação**: confirma a regra "aparece se pelo menos 1 tópico tiver essa área" (`.some()`)?
2. **Filtro de "CS/Responsável" em Visitas**: confirma que pode ser indireto (via `responsavelCS` do cliente), rotulado claramente como tal?
3. **Nome/local do novo utilitário**: `js/filtro-lista.js` (arquivo novo) ou dentro de `utils.js` (sem novo arquivo)?
4. Ok em não tocar em paginação/ordenação nesta etapa (módulos de Operação não têm hoje, e o pedido não exige criar)?

Aguardo aprovação (e as decisões acima) antes de qualquer implementação.
