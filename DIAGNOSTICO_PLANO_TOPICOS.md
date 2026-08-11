# Diagnóstico + Plano — Plano de Ação com Múltiplos Tópicos

**Status: 🔲 AGUARDANDO APROVAÇÃO — nenhuma alteração de código foi feita para produzir este documento (conforme a Skill `farol-dev`, item 6: mudança que toca múltiplos Services/telas exige diagnóstico e plano por escrito antes de codificar).**

---

## 1. Como o modelo atual está estruturado (lido no código real, não por suposição)

### Achado que precisa ser dito com transparência antes de qualquer proposta
O modelo real de hoje, confirmado em `js/planos.js` e `js/plano-service.js`, é:

```js
{
  id, criadoEm,
  titulo,               // texto livre, obrigatório
  descricao,            // texto livre, opcional
  responsavel,          // texto livre
  prazo,                // data
  prioridade,           // 'Alta' | 'Média' | 'Baixa'
  status,               // 'Não iniciado' | 'Em andamento' | 'Atrasado' | 'Concluído'
  percentualConcluido,  // 0-100
  comentarios: [],      // { data, autor, texto }
}
```

**Isto é estruturalmente diferente** dos campos que o pedido descreve como "hoje" (Data, Evento, CS, Apontamentos da Área, Problemas Identificados, Urgência, Sugestões de melhoria/Observações, Status). Não há campo `evento`, `cs`, `apontamentos`, `problemas` ou `urgencia` em nenhum lugar do código — nem no Service, nem no formulário, nem no modelo de dados. Também confirmado no seed: **nenhum dos 67 clientes de demonstração tem um plano cadastrado hoje** (`0` registros), então não há evidência, nos dados de exemplo, de como a equipe vem de fato preenchendo isso na prática — é bem possível que os campos citados no pedido estejam sendo digitados dentro do campo `descricao` (texto livre), de forma manual e sem estrutura, o que seria consistente com a motivação real do pedido (a Letícia sugerindo estruturar o que hoje provavelmente é texto corrido).

Isso não muda a resposta a nenhuma das 10 perguntas abaixo, mas precisa ser dito: a "estrutura atual" da sua descrição é o uso real que a equipe faz do campo de texto livre, não a estrutura formal do banco de dados.

## 2. Services, telas e estruturas afetadas (raio de impacto real, por leitura de código)

### Diretamente donos do dado
- `js/plano-service.js` — CRUD de plano (Service de domínio).
- `js/planos.js` — tela de lista global + card na Página do Cliente + modal de criar/editar.
- `js/data-service.js` — só inicializa `planos: []`; as 3 funções genéricas (`addSubItem`/`updateSubItem`/`deleteSubItem`) são agnósticas ao formato interno do plano, confirmado por leitura — **não precisam de alteração** para suportar uma sub-estrutura de tópicos dentro do plano.

### Consumidores externos (9 arquivos, cada um usando só 1-4 campos específicos, nunca o conteúdo detalhado)
| Arquivo | Campos usados | Para quê |
|---|---|---|
| `js/dashboard.js` | `status`, `prazo` | KPI "planos vencidos", "com plano aberto" |
| `js/feed-service.js` | `status`, `prazo` | Detectores do feed "O que mudou" |
| `js/agenda.js` | (mesmo padrão) | Prazos na Agenda |
| `js/clientes.js` | `status` | Contagem de "planos abertos" na Central de Informações |
| `js/health.js` | `status`, `prazo`, `prioridade` | Penalidade no cálculo do Health Score |
| `js/insight-risco-service.js` | `status` | Cruzamento com sinais de risco ativos |
| `js/insights.js` | `status`, `prazo` | Alertas de plano vencido |
| `js/riscos.js` | `id`, `titulo`, `status` | Vínculo opcional Sinal de Risco → Plano (`planoAcaoId`) |
| `js/timeline.js` | `titulo`, `descricao`, `status`, `criadoEm` | Eventos "plano criado"/"plano concluído" |

**Achado decisivo para a proposta**: nenhum desses 9 consumidores olha para o conteúdo detalhado do plano — todos tratam o plano como "uma tarefa com status e prazo, agregada em estatística". Isso define a estratégia de menor impacto (seção 9).

## 3. Proposta de novo modelo de dados: Plano + Tópicos

```js
{
  // --- Nível do Plano (cabeçalho do evento que gerou o plano) ---
  id, criadoEm,
  data,               // NOVO — data do evento (ex: 06/04/2026), antes só existia "prazo"
  evento,             // NOVO — ex: "Visita Presencial"
  responsavelCS,      // renomeado conceitualmente de "responsavel" para refletir "CS", mesmo campo
  titulo,             // MANTIDO — necessário para Timeline e vínculo de Sinal de Risco continuarem
                       // funcionando sem alteração; passa a ser derivado automaticamente
                       // (ex: "Visita Presencial — 06/04/2026") quando não preenchido à mão
  status,             // MANTIDO no nível do plano — mas agora DERIVADO dos tópicos (ver regra abaixo),
                       // não mais editado diretamente pelo usuário
  prazo,              // MANTIDO — derivado do menor prazo entre os tópicos em aberto, se houver
  prioridade,         // MANTIDO — derivado da maior urgência entre os tópicos (ver regra abaixo)
  percentualConcluido,// MANTIDO — derivado da proporção de tópicos concluídos
  comentarios: [],    // MANTIDO no nível do plano (comentário sobre o plano como um todo)

  topicos: [          // NOVO — array, 1 ou mais
    {
      id,
      titulo,               // ex: "Declaração de Matrícula / Semestre Atual"
      apontamentosDaArea,   // texto livre
      problemaIdentificado, // texto livre
      causa,                // NOVO campo pedido explicitamente
      urgencia,             // 'Alta' | 'Média' | 'Baixa' — mesma escala já usada em "prioridade"
      sugestaoMelhoria,     // texto livre (o pedido chama de "Sugestão de melhoria/Ação")
      status,               // 'Não iniciado' | 'Em andamento' | 'Atrasado' | 'Concluído' — mesma escala já usada
      criadoEm,
    },
  ],
}
```

### Regras de derivação (nível do Plano a partir dos Tópicos)
- `status` do plano = `'Concluído'` somente quando **todos** os tópicos estão `'Concluído'`; `'Em andamento'` se pelo menos um tópico não está `'Não iniciado'`; senão `'Não iniciado'`. (Mesma lógica que qualquer checklist com sub-itens já usa implicitamente em outras partes do sistema, como o percentual de progresso de plano já existente.)
- `prioridade`/urgência do plano = a maior urgência entre os tópicos em aberto (Alta > Média > Baixa) — isso é o que `health.js` precisa para continuar penalizando corretamente.
- `percentualConcluido` = `(tópicos concluídos / total de tópicos) × 100`, arredondado.
- `prazo` do plano (usado por Dashboard/Feed/Insights para "vencido") = o menor prazo entre os tópicos em aberto que tiverem prazo definido — **mas atenção**: o formato descrito no pedido não menciona prazo por tópico. Isso é uma decisão a confirmar com você (ver seção "Pontos que preciso que você decida", abaixo) — a proposta aqui assume que prazo pode continuar sendo só um campo do Plano (não por tópico), e as regras de derivação de status/prioridade não dependem de prazo, então isso não bloqueia a implementação.

**Por que este desenho, e não abandonar os campos de nível de Plano**: os 9 consumidores externos listados na seção 2 continuam lendo `plano.status`, `plano.prazo`, `plano.prioridade`, `plano.titulo` exatamente como já fazem hoje — **zero alteração necessária** nesses 9 arquivos. Toda a novidade fica isolada em `plano.topicos[]` mais a lógica de derivação, que vive dentro de `PlanoService` (o único lugar que já é responsável por regra de negócio do plano).

## 4. Proposta de interface

### Tela do cliente (aba "Plano de Ação")
- O card de cada plano passa a mostrar, no cabeçalho: `evento`, `data`, `responsavelCS`, e um resumo agregado (badge de status geral + progresso geral) — visualmente parecido com o card de hoje, só com esses 3 campos novos no topo.
- Abaixo do cabeçalho, os tópicos aparecem como uma lista expansível (um bloco por tópico), cada um com seus próprios campos e seu próprio badge de status/urgência — a mesma linguagem visual (`badge`, `card`) já usada em outras listas do sistema, sem inventar componente novo.
- Botão "Adicionar tópico" dentro do card do plano (não um novo card separado).
- Cada tópico tem seus próprios botões de editar/remover, análogos aos que o plano já tem hoje.
- Comentários continuam no nível do plano (não por tópico) — o pedido não menciona comentário por tópico, e mudar isso seria expandir escopo sem necessidade.

### Tela global "Plano de Ação" (lista de todos os clientes)
- A tabela continua mostrando 1 linha por Plano (não 1 linha por tópico) — Cliente, Evento, Data, Responsável, Status geral, Progresso geral — preservando a visão executiva atual.
- Ao clicar, abre a Página do Cliente na aba de Planos, como já acontece hoje.

### Modal de criação/edição
- Passa a ter 2 etapas visuais dentro do mesmo modal: dados do cabeçalho do plano (Data, Evento, Responsável/CS) e a lista de tópicos, cada um editável inline, com botão "+ Adicionar outro tópico" — em vez de abrir um segundo modal por tópico (mais simples de usar, e mais parecido com o exemplo real que você deu, onde tudo aparece junto).

## 5. Como preservar os planos existentes sem perder dado

- Nenhum campo hoje existente é removido: `titulo`, `descricao`, `responsavel`, `prazo`, `prioridade`, `status`, `percentualConcluido`, `comentarios` continuam existindo na estrutura — a mudança é *aditiva* (novos campos `data`, `evento`, `topicos[]`), nunca subtrativa.
- Planos que já existem hoje (formato antigo, sem `topicos[]`) continuam funcionando exatamente como antes em todo lugar que já os lê — porque os 9 consumidores externos só olham `status`/`prazo`/`prioridade`/`titulo`, que continuam existindo.
- Nenhuma migração destrutiva é necessária — ver seção 6.

## 6. Podem os planos atuais ser convertidos automaticamente?

Sim, de forma segura e não destrutiva — mesmo padrão de migração leve já usado em várias sprints anteriores deste projeto (`Object.assign` com um default, nunca sobrescrevendo o que já existe):

- Ao carregar um plano que não tem `topicos[]` (formato antigo), `PlanoService` cria automaticamente **um único tópico**, migrando `descricao` → `apontamentosDaArea` (o campo de texto livre mais próximo em significado) e mantendo `status`/`prioridade` originais nesse tópico único. Isso acontece na leitura (não precisa de um script de migração em lote nem altera o `localStorage` até a primeira edição), seguindo o mesmo princípio de "migração leve e reversível" já usado no projeto.
- **Nenhum dado é perdido nesse processo** — os campos originais continuam no nível do Plano também (não são apagados), e o novo tópico é uma cópia interpretada, não uma substituição.
- Conforme a regra de Dados/Persistência da Skill: antes de implementar isso, vou testar explicitamente — reconverter o mesmo plano várias vezes não deve duplicar tópicos, e um plano já no formato novo não deve ser "re-convertido" por engano.

## 7. Criação, edição, conclusão e acompanhamento por tópico

- **Criar tópico**: dentro do modal do plano (existente ou novo), botão "+ Adicionar tópico" adiciona um bloco de campos vazio à lista, sem fechar o modal.
- **Editar tópico**: os campos de cada tópico já vêm editáveis diretamente na lista (não é preciso abrir um modal por tópico).
- **Concluir um tópico**: mudar o `status` daquele tópico para "Concluído" — isso recalcula automaticamente o status/progresso agregado do plano (regra de derivação da seção 3), sem exigir nenhuma ação manual adicional do usuário.
- **Remover um tópico**: botão de remover por tópico, com confirmação (mesmo padrão já usado para remover planos inteiros e outras sub-coleções).
- **Acompanhamento**: a aba de Planos do cliente já mostra todos os planos com seus tópicos expandidos — não é necessário um lugar novo de "acompanhamento", é uma extensão natural da visualização já existente.

## 8. Impactos em Dashboard, indicadores, filtros e demais módulos

Com o desenho proposto (derivação no nível do Plano), o impacto real é **zero alteração de código** nos 9 consumidores listados na seção 2 — eles continuam lendo os mesmos campos, agora computados por `PlanoService` em vez de editados manualmente. Isso precisa ser **validado por teste**, não só assumido — ver seção "Validação planejada".

Um efeito de comportamento (não de código) que vale registrar: hoje o usuário edita `status` do plano diretamente; depois desta mudança, `status` do plano deixa de ser editável diretamente (passa a ser sempre derivado dos tópicos). Isso é uma mudança de comportamento visível para quem já usa o Plano de Ação hoje — importante que você confirme que essa é a intenção antes de eu implementar.

## 9. Menor alteração estrutural possível, sem comprometer evolução futura

A proposta acima já é desenhada como a menor alteração real:
- Nenhum novo Service — a lógica de tópicos vive dentro do `PlanoService` já existente (funções novas: `adicionarTopico`, `atualizarTopico`, `removerTopico`, e a lógica de derivação), não um `TopicoService` à parte, porque tópico não existe fora do contexto de um plano (não é uma entidade independente).
- Nenhuma alteração no `DataService` — confirmado que as funções genéricas já suportam isso.
- Nenhuma alteração nos 9 consumidores externos.
- Migração automática na leitura, sem script em lote nem versionamento de schema.

Isso deixa espaço para evolução futura sem retrabalho: se um dia for preciso ter prazo por tópico, comentário por tópico, ou vínculo de Sinal de Risco a um tópico específico (não ao plano inteiro), a estrutura de `topicos[]` já comporta esses campos adicionais sem quebrar nada do que for implementado agora.

## 10. Riscos e efeitos colaterais identificados

| Risco | Mitigação proposta |
|---|---|
| Migração automática duplicar tópico em re-leituras sucessivas | Testar explicitamente: carregar o mesmo plano migrado várias vezes deve manter exatamente 1 tópico, nunca acumular |
| `status` do plano deixar de ser editável diretamente pode confundir quem já usa o sistema | Confirmar com você se essa mudança de comportamento é aceitável, antes de implementar (pergunta na seção seguinte) |
| Vínculo `planoAcaoId` (Sinal de Risco → Plano) ficar ambíguo se o plano tiver múltiplos tópicos de urgências diferentes | Proposta: o vínculo continua apontando para o Plano inteiro (não por tópico), sem alteração — é assim que já funciona hoje e o pedido não pede o contrário |
| `health.js` calcular penalidade errada se a derivação de `prioridade` não seguir exatamente a mesma escala já usada | Testar o cálculo de Health Score antes/depois com o mesmo conjunto de dados, confirmando que o resultado não muda para planos migrados do formato antigo |
| Encontrar, durante a implementação, que algum dos 9 consumidores externos usa um campo que não detectei nesta leitura | Rodar a bateria completa das 17 rotas + fluxos que tocam plano (Dashboard, Feed, Health, Insights, Riscos, Timeline, Agenda) antes de considerar concluído — não assumir que a lista de 9 está 100% completa sem testar |

## Pontos que preciso que você decida antes de eu implementar

1. **`status` do plano deixar de ser editável diretamente** (passa a ser sempre derivado dos tópicos) — confirma que é essa a intenção?
2. **Prazo por tópico**: o exemplo que você deu não menciona prazo por tópico, só "Urgência". Confirma que prazo continua existindo só no nível do Plano (não por tópico) nesta primeira versão?
3. **Planos sem nenhum tópico ainda** (por exemplo, um plano recém-criado antes do usuário preencher o primeiro tópico) — deve ser permitido salvar assim, ou pelo menos 1 tópico deve ser obrigatório para criar o plano?

---

Aguardo sua aprovação (e as 3 decisões acima) antes de qualquer implementação.
