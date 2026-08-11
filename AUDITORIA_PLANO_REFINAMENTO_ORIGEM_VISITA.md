# Auditoria + Plano — Refinamento Estrutural do Plano de Ação + Relacionamento com Visitas

**Status: 🔲 AGUARDANDO APROVAÇÃO — nenhuma alteração de código foi feita para produzir este documento (Skill `farol-dev`: mudança que toca múltiplos pontos de um módulo exige diagnóstico e plano por escrito antes de codificar).**

---

## 1. Auditoria do modelo atual (confirmado por leitura linha a linha, não por memória)

### O problema relatado, confirmado tecnicamente
Em `js/planos.js`, função `abrirModalPlano`, o payload gravado é:
```js
const payloadPlano = {
  data, evento, titulo: evento, // <- AQUI: Título é literalmente uma cópia do Evento
  responsavelCS, prazo,
};
```
E na exibição (`planoCardHtml`, linha 120): `${p.evento || p.titulo}` em destaque (`font-semibold`) no topo do card. **Não existe hoje nenhum campo de "Título do Plano" com identidade própria** — o que existe é só "Evento", copiado para dentro de `titulo` por compatibilidade com os consumidores externos. Isso confirma exatamente o problema que você descreveu.

### Modelo real do Plano hoje
```js
{
  id, criadoEm, data, evento, titulo (= evento, hoje),
  responsavelCS, prazo,           // nível de Plano
  status, prioridade, percentualConcluido,  // DERIVADOS dos tópicos (não editáveis à mão)
  comentarios: [],
  topicos: [
    { id, titulo, apontamentosDaArea, problemaIdentificado, causa,
      urgencia, sugestaoMelhoria, status, criadoEm },
  ],
}
```

### Onde cada peça vive (arquivos e funções exatos)
| Peça | Arquivo | Função |
|---|---|---|
| Modelo/regra de negócio, migração, derivação | `js/plano-service.js` | `_migrarSeNecessario`, `_derivar`, `criar`, `atualizar`, `atualizarTopicos` |
| Persistência (delegação fina) | `js/storage.js` | `addPlano`, `updatePlano`, `atualizarTopicosPlano`, `deletePlano`, `addComentarioPlano` (todas só chamam `PlanoService`) |
| Sub-coleção bruta | `js/data-service.js` | só inicializa `planos: []`; `addSubItem`/`updateSubItem`/`deleteSubItem` são genéricos, já confirmados agnósticos ao formato interno |
| Modal de criação/edição | `js/planos.js` | `abrirModalPlano`, `topicoFormHtml` |
| Card de exibição (lista do cliente) | `js/planos.js` | `planoCardHtml`, `topicoDetailsHtml` |
| Tabela global (todos os clientes) | `js/planos.js` | `renderLista`, `planoRowHtml` |

### Consumidores externos de `plano.titulo` e `plano.prazo` (nível de Plano) — **7 arquivos, 10 pontos**
Confirmado por busca exaustiva: `Dashboard` (planos vencidos), `Feed` (2 detectores), `Insights` (planos atrasados), `Riscos` (vínculo com Sinal de Risco, 2 pontos — exibição e seletor), `Timeline` (2 eventos), `Agenda` (planos vencidos), `Central de Informações` (resumo de planos abertos). **Todos leem `p.titulo` para exibir o "nome" do plano**, e `p.prazo` para calcular vencimento no nível do plano (não por tópico).

**Isso é a peça-chave da estratégia de menor impacto**: se o novo campo "Título do Plano" (genuinamente digitado pelo usuário, não copiado do Evento) continuar sendo gravado também em `plano.titulo`, esses 7 arquivos passam a exibir o Título real automaticamente — **zero alteração necessária neles**. É a correção do problema relatado se propagando para toda a aplicação sem expandir escopo.

### Vínculo com Sinal de Risco (precedente relevante para o item 5 do pedido)
`sinalRisco.planoAcaoId` é hoje um "ID solto" apontando para um plano — exatamente o anti-padrão que o próprio projeto já identificou e começou a corrigir com `OrigemRef` (ver próxima seção).

## 2. Auditoria de Visitas e do padrão de vínculo entre entidades

### `VisitaService` (`js/visita-service.js`)
API: `listarPorCliente(cliente)`, `criar`, `atualizar`, `remover`. Cada visita tem `id`, `data`, `tipo`, e vive em `cliente.visitas[]`. **Nenhuma alteração necessária aqui** — o Plano só precisa *ler* visitas já existentes (`VisitaService.listarPorCliente`), nunca criar ou modificar uma.

### `OrigemRef` (`js/origem-ref.js`) — já existe, já é o padrão certo, não preciso inventar nada
Achado decisivo: este utilitário **já existe no projeto**, criado especificamente para "toda entidade que nascer a partir de outra armazenar sua origem no mesmo formato, em vez de cada módulo inventar seu próprio campo de referência solto" — citando textualmente o próprio comentário do arquivo, que menciona `sinalRisco.planoAcaoId` como o exemplo do anti-padrão a evitar. Já cobre `'visita'` como tipo válido, já resolve (`OrigemRef.resolver(cliente, origem)`) buscando em `cliente.visitas`, já tem `labelTipo('visita')` → `"Visita"`.

**Isso decide o formato do novo campo sem ambiguidade**: o Plano deve armazenar `origem: OrigemRef.criar('visita', visitaId)` (ou `null`), não um campo solto como `visitaId` — seguindo exatamente o mesmo padrão que `RiscoService` já usa (`novo.origem = novo.planoAcaoId ? OrigemRef.criar('plano', novo.planoAcaoId) : null`, em `js/risco-service.js`).

### Navegação "Abrir visita" — o que já existe, e o que não existe
Confirmado: `App.goToCliente(clienteId, 'visitas')` já existe e navega para a aba "Visitas" da Página do Cliente correta. **Não existe** hoje nenhum mecanismo de destacar/rolar até uma visita específica dentro dessa lista — a aba simplesmente lista todas as visitas do cliente. Criar esse destaque automático estaria fora do escopo estrito do pedido ("utilize a navegação já existente"), então a proposta usa exatamente essa navegação, sem inventar um mecanismo de anchor novo.

## 3. Proposta de novo modelo do Plano

```js
{
  id, criadoEm,
  titulo,              // NOVO campo real — nome do plano, digitado pelo usuário, com destaque visual
  origemTipo,          // NOVO — 'Visita' | 'SAC' | 'Reunião' | 'Solicitação do cliente' | 'Identificação do CS' | 'Outro'
  origem,              // NOVO — { tipo: 'visita', id } via OrigemRef, ou null (preenchido só quando origemTipo === 'Visita' e uma visita for selecionada)
  responsavelCS,       // MANTIDO (já existente)
  prazo,               // MANTIDO — "prazo geral", nível de Plano (item 1 do pedido: opcional)

  // Compatibilidade — nunca removidos, sempre espelhando o Título real:
  evento,              // MANTIDO apenas como sinônimo histórico de origemTipo/contexto textual — deixa de ser copiado para `titulo`
  data,                // MANTIDO (campo "Data" já existente, continua existindo)

  status, prioridade, percentualConcluido,  // MANTIDOS, DERIVADOS dos tópicos (sem alteração de regra)
  comentarios: [],     // MANTIDO, sem alteração

  topicos: [
    {
      id,
      titulo,                 // MANTIDO
      areaResponsavel,        // NOVO*
      responsavelAcao,        // NOVO
      prazo,                  // NOVO* — prazo por tópico, independente do prazo geral
      prioridade,             // RENOMEADO de `urgencia` para `prioridade` — ver nota abaixo
      status,                 // MANTIDO
      apontamentosDaArea,     // MANTIDO
      problemaIdentificado,   // MANTIDO
      causa,                  // MANTIDO
      acaoSolucaoProposta,    // RENOMEADO de `sugestaoMelhoria` — mesmo campo, nome mais fiel ao pedido
      observacoes,            // NOVO
      dataConclusao,          // NOVO — preenchida automaticamente quando o tópico é marcado "Concluído" (sem exigir digitação manual)
      criadoEm,
    },
  ],
}
```
`*` = obrigatório, conforme pedido ("Título*", "Área responsável*", "Prazo do tópico*").

### Nota sobre o rename `urgencia` → `prioridade` e `sugestaoMelhoria` → `acaoSolucaoProposta`
O pedido usa "Prioridade" e "Ação / Solução Proposta" como nomes de campo do tópico — diferente dos nomes que a implementação anterior usou (`urgencia`, `sugestaoMelhoria`). Como você instruiu para não reescrever o módulo, a proposta é: **manter compatibilidade lendo o nome antigo como alias na migração** (um tópico já salvo com `urgencia` continua funcionando, sem edição manual necessária — o Service passa a aceitar os dois nomes), evitando qualquer perda de dado já digitado nesta sessão.

## 4. Status do plano — confirmado sem necessidade de alteração

A derivação já produz exatamente `'Não iniciado'` / `'Em andamento'` / `'Concluído'` — **nunca** `'Atrasado'` automaticamente (confirmado lendo `_derivar()`). `'Atrasado'` continua existindo só como opção manual de status **do tópico** (não do plano), o que já está alinhado ao pedido. Nenhuma alteração necessária nesta regra.

## 5. Proposta de card (lista de planos)

```
[Título do Plano]                                    ← destaque visual real (não mais o Evento)
Origem: Visita Presencial · 06/04/2026 · Letícia Beulke   [Abrir visita →]  ← só aparece o link quando origemTipo = Visita e houver vínculo
5 tópicos · 0 concluídos · 0%
Prazo geral: 30/04/2026

  [Tópico 1] Título | Área responsável | Prazo | Prioridade | Status   (recolhido)
  [Tópico 2] ...
```
O "Evento" deixa de ser exibido como texto em destaque — passa a ser parte da linha de metadado "Origem: [tipo] · [data] · [responsável]", exatamente como no exemplo que você deu.

## 6. Fluxo de criação/edição

- Modal continua único (sem virar wizard, mantendo a decisão já tomada anteriormente): campos de cabeçalho do Plano (Título*, Origem do Plano — select, Visita relacionada — select que só aparece quando Origem = "Visita", Responsável CS, Prazo geral) seguidos da lista de tópicos editáveis inline, cada um agora com os campos novos (Área responsável*, Responsável pela ação, Prazo do tópico*, Prioridade, Observações) além dos já existentes.
- "Visita relacionada": populado via `VisitaService.listarPorCliente(cliente)`, exibindo data + tipo de cada visita para o usuário escolher — sem duplicar nenhum dado da visita, só guardando a referência.
- "Data de conclusão" do tópico: não é um campo digitável — passa a ser preenchida automaticamente pelo Service quando `status` do tópico muda para "Concluído" (e limpa se o status for revertido), sem exigir ação manual extra.

## 7. Migração e compatibilidade — sem alteração da lógica já validada, só extensão aditiva

A migração automática e idempotente já implementada (`_migrarSeNecessario`) continua funcionando exatamente como está. A extensão necessária é puramente aditiva:
- Um plano antigo (sem `titulo` próprio) recebe `titulo = evento || 'Plano de ação'` na migração — preservando visibilidade, nunca perdendo informação.
- Um tópico antigo (sem os campos novos) recebe defaults seguros (`areaResponsavel: ''`, `responsavelAcao: ''`, `prazo: null`, `observacoes: ''`, `dataConclusao: null`) só no momento da leitura — sem gravação automática, mesma filosofia já usada (migração na leitura, aditiva, idempotente).
- **Nenhum dado será perdido**: os campos com nome antigo (`urgencia`, `sugestaoMelhoria`) continuam existindo nos tópicos já salvos; o Service passa a também reconhecer os nomes novos, sem remover os antigos.
- Será testado explicitamente (conforme a regra de Dados/Persistência da Skill): reler um plano migrado várias vezes não duplica nem altera nada; um plano criado na sessão anterior (com Evento=Título) continua exibido e editável sem erro.

## 8. O que este plano explicitamente NÃO faz

- Não reescreve o módulo do zero — todas as funções já existentes (`_derivar`, `_migrarSeNecessario`, `criar`, `atualizarTopicos`, `renderLista`, `todosPlanos`) são estendidas, não substituídas.
- Não altera identidade visual, sidebar, topbar, Dashboard, ou qualquer outro módulo fora do Plano de Ação e da leitura (somente leitura) de Visitas.
- Não cria uma nova estrutura paralela de Visitas — usa exclusivamente `VisitaService.listarPorCliente` e `OrigemRef`, ambos já existentes.
- Não altera o cálculo de Health Score, Feed, Insights, Dashboard, Timeline, Riscos ou Agenda — a estratégia de manter `titulo`/`prazo`/`status`/`prioridade` (nível de plano) com os mesmos nomes garante compatibilidade automática.
- Não remove "Atrasado" como opção de status de tópico — não foi pedido, e continua sendo uma escolha manual válida.

## 9. Riscos e efeitos colaterais identificados

| Risco | Mitigação |
|---|---|
| Um plano já criado nesta sessão anterior (Evento copiado para Título) precisa continuar exibindo algo sensato até ser editado | Migração preenche `titulo` a partir de `evento` quando `titulo` ainda não for um valor "real" (heurística: se não houver Título digitado explicitamente, usar o Evento como fallback, nunca ficar vazio) |
| Confundir `prazo` de nível de Plano com `prazo` de tópico nos 6 consumidores externos | Nenhum dos 6 arquivos externos é alterado — eles continuam lendo exclusivamente `plano.prazo` (nível de plano), nunca tocam em `topicos[].prazo` |
| Vínculo com Visita apontando para uma visita depois excluída | `OrigemRef.resolver()` já devolve `null` nesse caso (comportamento já existente e testado para outros tipos) — a interface deve tratar isso como "visita relacionada não encontrada", sem quebrar |
| Rename de campo (`urgencia`→`prioridade`, `sugestaoMelhoria`→`acaoSolucaoProposta`) confundir leitura de tópicos já salvos nesta sessão | Migração de tópico aceita os dois nomes (alias), testado explicitamente antes de considerar concluído |

## 10. Validação planejada após aprovação

- Criar plano novo com Título distinto do Evento/Origem — confirmar que o Título (não o Evento) aparece em destaque no card.
- Criar plano com Origem = "Visita" e uma visita selecionada — confirmar navegação "Abrir visita" leva à aba correta do cliente certo.
- Testar os 7 consumidores externos (Dashboard, Feed, Insights, Riscos, Timeline, Agenda, Central de Informações) exibindo o Título real automaticamente, sem qualquer alteração de código neles.
- Testar prazo por tópico e prazo geral coexistindo sem conflito.
- Testar migração: plano desta sessão anterior (Evento=Título) e tópico com nomes antigos de campo (`urgencia`, `sugestaoMelhoria`) continuam funcionando sem perda.
- Regressão completa dos módulos consumidores, como já feito na implementação anterior.

---

Aguardo sua aprovação (ou ajustes) antes de qualquer implementação.
