# Projeto de Arquitetura — Sprint v0.15.0 "Oportunidades CS"

**Status: 🔲 AGUARDANDO APROVAÇÃO — nenhum código foi escrito para produzir este documento.**

Este documento projeta o módulo completo antes da primeira linha de implementação. Toda decisão foi verificada contra o código real do sistema (não contra suposição) — em particular, três preparações já existentes foram usadas como base direta: `OrigemRef` (v0.7.0), `UsuarioService` (v0.7.0) e os campos comerciais do cliente (`servicosContratados`, `solucoesContratadas`, `modelo`, `contrato`, `licenciamento` — v0.8.0).

---

## 0. Princípio orientador

Uma Oportunidade CS **não é um negócio fechado** — é um sinal comercial positivo identificado pelo Customer Success (o inverso estrutural de um Sinal de Risco) que precisa ser **encaminhado** ao Gerente de Contas ou time comercial para virar, de fato, uma venda. O Farol nunca gerencia o funil comercial em si (isso é CRM) — ele **demonstra o valor gerado pelo CS** ao identificar e encaminhar esses sinais. Essa distinção orienta todo o modelo abaixo: o ciclo de vida da Oportunidade termina quando ela é encaminhada e, depois, quando o resultado dela é conhecido — não quando "a venda fecha", porque fechar a venda não é ação do CS.

---

## 1. Modelo de dados

### 1.1 Nova sub-coleção `oportunidades`

Seguindo exatamente o padrão já estabelecido (Visita, SAC, Plano, Sinal de Risco): array dentro de cada cliente, cada item com `id` próprio, Service dedicado, nunca acessado diretamente por nenhuma tela.

```js
{
  id: 'oport_xxx',
  categoria: 'Nova Solução' | 'Serviço' | 'Projeto' | 'Licenciamento' | 'Outro',
  tipo: string | null,           // ver 1.2 — dinâmico (id do Catálogo) para Nova Solução/Serviço, lista fixa para Projeto/Licenciamento
  descricao: string,             // obrigatória quando categoria === 'Outro', opcional nas demais
  necessidadeIdentificada: string,   // NOVO CAMPO — obrigatório, ver 1.7
  valorPotencial: number | null,     // R$/mês, opcional — nem toda oportunidade tem valor calculável
  probabilidade: 20 | 40 | 60 | 80 | 100 | null,   // NOVO CAMPO — opcional, ver 1.8
  status: 'Identificada' | 'Encaminhada' | 'Em acompanhamento' | 'Convertida' | 'Não convertida' | 'Descartada',  // fluxo revisado, ver seção 2
  origem: { tipo, id } | null,   // OrigemRef — de onde esta oportunidade nasceu
  responsavelCSId: string | null,     // quem identificou (referência a Usuario)
  encaminhadaParaId: string | null,   // a quem foi encaminhada (referência a Usuario, tipicamente Gerente de Contas)
  dataIdentificacao: string,     // ISO date
  dataEncaminhamento: string | null,
  dataResultado: string | null,  // quando o status virou Convertida/Não convertida/Descartada
  motivoResultado: string | null,     // por que converteu ou não — preenchido no encerramento
  idExterno: string | null,      // NOVO CAMPO reservado — ver seção 7
  criadoEm: string,              // timestamp ISO completo (criadoEm, não dataIdentificacao — mesma distinção já usada em Sinal de Risco entre "quando o fato ocorreu" e "quando foi registrado")
  registradoPor: string,         // nome do usuário logado no momento do registro (string, mesmo padrão de `registradoPor` em Sinal de Risco)
}
```

### 1.2 Categorias e tipos — revisado após aprovação do usuário

**Decisão original descartada**: as categorias comerciais genéricas (Upsell, Cross-sell, Expansão, Renovação, Indicação) foram rejeitadas por não refletirem a realidade do Customer Success da Techne.

**Nova modelagem proposta.** A lista de exemplos fornecida pelo usuário (Nova Solução, Serviço, Consultoria, Projeto, Treinamento, Integração, Licenciamento, Banco de Horas, Sustentação, Apoio Operação, Desenvolvimento, Outro) mistura, na verdade, dois níveis conceituais diferentes:
- **Tipos de engajamento** — a natureza do que está sendo oferecido: Consultoria, Projeto, Treinamento, Desenvolvimento, Integração.
- **Nomes específicos de solução/serviço** — Banco de Horas, Sustentação, Apoio Operação são exatamente os 3 itens já cadastrados no Catálogo de Soluções (`config.catalogoSolucoes`, categoria `'Serviço'`) desde a v0.8.0; "Licenciamento" e "Nova Solução" apontam para o mesmo catálogo (categorias Macrofuncionalidade/Plugin/Add-on) ou para o campo `licenciamento` do cliente.

Colocar isso tudo em um único nível de "categoria" misturaria dois vocabulários diferentes e obrigaria a manter duas listas fixas em sincronia manualmente (a lista de categorias de Oportunidade e a lista real do Catálogo de Soluções) — exatamente o tipo de duplicação que o Catálogo de Soluções foi criado para evitar na v0.8.0.

**Modelagem proposta — dois níveis, ecoando o padrão já usado em Sinal de Risco (categoria + tipo), mas com uma diferença importante**:

```js
categoriasOportunidade: [
  'Nova Solução',      // Macrofuncionalidade/Plugin/Add-on que o cliente não possui
  'Serviço',           // Sustentação, Banco de Horas, Apoio Operação ou outro do Catálogo
  'Projeto',           // Consultoria, Desenvolvimento, Integração, Treinamento — engajamentos sob demanda
  'Licenciamento',     // Expansão de volume (mais alunos/usuários) no que já é contratado
  'Outro',
],
tiposOportunidadePorCategoria: {
  'Nova Solução': [], // dinâmico — ver abaixo
  'Serviço': [],      // dinâmico — ver abaixo
  'Projeto': [
    'Consultoria',
    'Desenvolvimento',
    'Integração',
    'Treinamento',
  ],
  'Licenciamento': [
    'Aumento de alunos/usuários contratados',
    'Nova unidade/campus',
  ],
  'Outro': [],
},
```

**A diferença estrutural chave**: para as categorias `'Nova Solução'` e `'Serviço'`, o campo `tipo` **não vem de uma lista estática em `DEFAULT_CONFIG`** — vem dinamicamente do `SolucaoService`. Quando o CS escolhe categoria "Nova Solução", o campo `tipo` na tela lista as soluções do catálogo (`SolucaoService.listarSolucoesProduto()`) que o cliente **ainda não possui** — ou seja, a oportunidade já nasce apontando para o item exato do Catálogo (`tipo` grava o `id` da solução, não uma string livre). O mesmo vale para "Serviço" com `SolucaoService.listarServicos()`. Isso significa que uma Oportunidade de "Nova Solução" está estruturalmente conectada ao mesmo Catálogo de Soluções que, quando convertida, deveria ser refletida em `cliente.cadastro.solucoesContratadas` — uma costura direta entre os dois módulos que a lista de categorias genéricas original não tinha.

**Validação, revisitada**: `categoria === 'Outro'` continua exigindo `descricao`; `categoria === 'Projeto'` ou `'Licenciamento'` exige `tipo` de uma lista fixa (igual ao padrão de Sinal de Risco); `categoria === 'Nova Solução'` ou `'Serviço'` exige um `tipo` que seja um ID válido do Catálogo de Soluções ativo.

**Impacto arquitetural desta mudança**: nenhum Service novo é necessário além dos já projetados — `OportunidadeService` passa a ter uma dependência direta de `SolucaoService` (que já existe desde a v0.8.0) para resolver os tipos dinâmicos, no mesmo espírito de como `RiscoService` já depende de `OrigemRef`. Isso não altera a arquitetura geral, só adiciona uma linha à lista de dependências do novo Service.

### 1.3 Correção necessária em `OrigemRef` (achado real durante este projeto de design)

`OrigemRef.resolver()` já lista `'oportunidade'` em `TIPOS_VALIDOS` e em `labelTipo()`, mas o mapa interno `colecaoPorTipo` (usado para resolver a referência de volta ao registro real) **não inclui `oportunidade: 'oportunidades'`**. Sem essa correção de uma linha, qualquer entidade futura que nascer *a partir de* uma Oportunidade (ex: uma Reunião de follow-up) teria sua origem resolvida como `null` silenciosamente. Este ajuste faz parte da implementação da v0.15.0, não é uma sprint separada — é uma linha dentro de um arquivo já existente.

### 1.4 Vínculo com origem: os 6 tipos de origem já cobertos

O `origem` de uma Oportunidade usa exatamente o padrão já existente. As origens possíveis, todas já suportadas por `OrigemRef.TIPOS_VALIDOS`, exceto uma:

| Origem citada no pedido original | Tipo em `OrigemRef` | Status |
|---|---|---|
| Visita | `visita` | ✅ já existe |
| Reunião | `reuniao` | ✅ já existe (tipo cadastrado, mas a entidade Reunião em si ainda não existe — ver 1.5) |
| SAC | `sac` | ✅ já existe |
| Plano de Ação | `plano` | ✅ já existe |
| Timeline | — | ⚠️ decisão necessária, ver abaixo |
| Relacionamento | — | ⚠️ decisão necessária, ver abaixo |
| WhatsApp / E-mail / Ligação | — | ⚠️ decisão necessária, ver abaixo |
| Outro | `outro` | ✅ já existe |

**Decisão proposta (peço aprovação explícita neste ponto):** "Timeline" e "Relacionamento" não são fontes de dados no sentido de sub-coleção — são *visões* sobre dados que já vêm de outras sub-coleções. Uma oportunidade "originada da Timeline" na prática está apontando para o evento real por trás dela (uma visita, um SAC, etc.) — então não preciso de um tipo de origem próprio para isso; a tela de criação de oportunidade a partir da Timeline simplesmente pergunta "a partir de qual evento?" e resolve para o tipo real. "WhatsApp / E-mail / Ligação" são **canais de contato**, não sub-coleções com registro próprio hoje — proponho tratá-los como um novo tipo de origem `contato_direto` com um campo textual livre de canal (`{ tipo: 'contato_direto', id: null, canal: 'WhatsApp' }`), já que não há hoje (e não haverá até a v0.11.0/Relacionamento) uma sub-coleção de "interações de contato direto" para referenciar por ID. Isso muda o formato de `OrigemRef` minimamente (aceitar metadado extra opcional) — sinalizo isso explicitamente para aprovação, é a única extensão de contrato que este módulo pediria em `OrigemRef`.

### 1.5 "Reunião" como entidade — decisão que este módulo não pode evitar

O ROADMAP já registra que a decisão de "Reunião ser entidade própria ou variação de Visita" está pendente para a v0.11.0. Mas o pedido original de Oportunidades cita "Reunião" como origem possível **nesta sprint**. Proponho: nesta sprint, tratar "Reunião" como **um valor do campo `tipo`** dentro de uma Visita já existente (`visita.tipo === 'Reunião'`), reaproveitando `origem: { tipo: 'visita', id }` — sem criar uma entidade `Reuniao` agora. Quando a v0.11.0 modelar Reunião como entidade própria, será necessário migrar essas referências — documentado como limitação conhecida, não como bloqueio.

### 1.6 `responsavelCSId` — decisão que o ROADMAP já sinalizava como pendente

O pedido de "qual CS gera mais oportunidades" (indicador explícito, ver seção 12) depende de agrupamento confiável por pessoa. Hoje `cadastro.responsavelCSId` é *best-effort* (vinculado automaticamente só quando o nome bate exatamente). Para a Oportunidade, proponho: `oportunidade.responsavelCSId` é **preenchido a partir do usuário logado no momento da criação** (`config.usuarioAtual` resolvido via `UsuarioService.encontrarPorNome`), não copiado de `cliente.cadastro.responsavelCSId` — porque quem identifica a oportunidade pode não ser o responsável CS cadastrado do cliente (ex: alguém cobrindo férias). Isso evita que a mesma fragilidade do cadastro do cliente se propague para o ranking de produtividade por CS. Ainda assim, a limitação de fundo (`encontrarPorNome` é exato, não fuzzy) permanece — documentada, não resolvida nesta sprint.

### 1.7 Necessidade Identificada (novo campo, obrigatório — adicionado após aprovação do usuário)

```js
necessidadesOportunidade: [
  'Automatizar processo',
  'Melhorar integração',
  'Reduzir retrabalho',
  'Crescimento da operação',
  'Nova unidade',
  'Exigência legal',
  'Melhorar performance',
  'Outro',
],
```

Adicionado a `DEFAULT_CONFIG`, mesmo padrão de lista fechada cadastrável (mas sem categoria/tipo aninhado — é uma lista simples, mais parecida com `modelosImplantacao`/`statusContrato` da v0.8.0 do que com o par categoria/tipo de Sinal de Risco). Campo **obrigatório** em `validar()` — diferente de `descricao`, que continua opcional exceto quando `categoria === 'Outro'`.

**Por que este campo é estruturalmente importante** (conforme o usuário nomeou: "extremamente importante para futuras análises e indicadores"): `necessidadeIdentificada` é o único campo do modelo que captura o **motivo de negócio do cliente**, independente da solução que o CS ofereceu para atendê-lo. Isso separa duas perguntas que hoje ficariam misturadas em `categoria`/`tipo`: "o que o CS ofereceu" (categoria/tipo) vs. "por que o cliente precisava disso" (necessidade identificada). Essa separação é o que permite, no futuro, cruzar necessidades recorrentes com categorias de solução (ex: "quantas oportunidades de 'Crescimento da operação' se tornaram 'Licenciamento' vs. 'Nova Solução'?") — um tipo de indicador que a modelagem original (só categoria) não conseguiria responder sem essa segunda dimensão.

### 1.8 Probabilidade (novo campo, opcional — adicionado após aprovação do usuário)

```js
probabilidadesOportunidade: [20, 40, 60, 80, 100],  // %, adicionado a DEFAULT_CONFIG
```

Campo `probabilidade: number | null` na Oportunidade — valores fechados (20/40/60/80/100), não um slider livre, conforme especificado. **Opcional**, não obrigatório: nem todo CS vai querer estimar isso no momento do registro, e forçar o preenchimento aumentaria a fricção de uma ação que precisa ser rápida (registrar uma oportunidade durante ou logo após uma interação com o cliente).

**Reforço explícito do princípio do usuário**: este campo é uma estimativa qualitativa do CS, não um dado de funil comercial gerenciado pelo Farol — a interface deve deixar isso claro (ex: um texto de apoio "estimativa do CS, não substitui a avaliação do time comercial"). Nenhum cálculo é implementado nesta sprint — `valorPotencialPonderado` (`valorPotencial × probabilidade / 100`) é mencionado como indicador futuro na seção 3 (Services), mas **não faz parte do MVP de `OportunidadeService`**; é uma função que poderia ser adicionada em uma sprint futura sem qualquer mudança de modelo, porque os dois campos que ela precisa (`valorPotencial`, `probabilidade`) já existem desde este design.

---

## 2. Fluxo completo — revisado após aprovação do usuário

```
1. IDENTIFICAÇÃO
   CS percebe um sinal comercial positivo durante uma interação com o
   cliente (visita, reunião, SAC, ligação, etc.) e registra uma
   Oportunidade — pela Página do Cliente, pela lista global, ou por uma
   ação rápida a partir de um evento do Feed Inteligente/Meu Dia.
   Status inicial: "Identificada".

2. ENCAMINHAMENTO
   A oportunidade é marcada como "Encaminhada", com `encaminhadaParaId`
   preenchido (tipicamente o Gerente de Contas do cliente, mas o campo
   aceita qualquer Usuario). Diferente do fluxo original proposto, o
   encaminhamento agora vem imediatamente após a identificação — não
   existe mais uma etapa intermediária de "avaliação" antes de
   encaminhar.

3. EM ACOMPANHAMENTO
   Depois de encaminhada, a oportunidade entra em "Em acompanhamento" —
   o CS continua monitorando o andamento junto ao comercial/cliente,
   mesmo sem gerenciar o funil em si. Esta etapa substitui a antiga
   "Em avaliação": o nome antigo sugeria uma etapa de análise anterior
   ao encaminhamento; o nome novo reflete corretamente o papel do CS,
   que é acompanhar depois de encaminhar, não avaliar antes.

4. RESULTADO
   Quando o resultado é conhecido, a oportunidade é encerrada como
   "Convertida", "Não convertida" ou "Descartada" (esta última reservada
   para oportunidades que nunca chegaram a ser encaminhadas e não farão
   sentido reavaliar — ex: o CS percebeu depois que não havia necessidade
   real). `dataResultado` e `motivoResultado` são preenchidos no
   encerramento — mesmo padrão do modal de encerramento já usado em
   Sinal de Risco.
```

**Nota de fidelidade ao padrão já estabelecido**: assim como em Sinal de Risco, o Service **não impede transições fora de ordem** (ex: voltar de "Em acompanhamento" para "Encaminhada", ou ir direto de "Identificada" para "Descartada" sem passar por Encaminhada). A tela oferece os botões que fazem sentido no contexto, mas a regra de negócio não bloqueia edição manual do status.

**Impacto desta mudança na arquitetura**: nenhum. A alteração é inteiramente de nomenclatura e ordem dos valores possíveis de `status` — não introduz nem remove nenhuma transição que exigisse lógica nova em `OportunidadeService`. O único ponto de código afetado é a lista `statusOportunidade` em `DEFAULT_CONFIG` (seção 1.1) e os rótulos usados nas telas — nenhum Service, integração ou indicador precisa de ajuste estrutural por essa mudança específica.

---

## 3. Novos Services

Dois Services pedidos explicitamente no ROADMAP, seguindo com precisão o molde de `RiscoService`/`DashboardRiscoService`.

### `OportunidadeService`
```
listarPorCliente(cliente)
listarAtivasPorCliente(cliente)        // Identificada, Encaminhada, Em acompanhamento
obterPorId(cliente, oportunidadeId)
estaAtiva(oportunidade)
estaEncerrada(oportunidade)             // Convertida, Não convertida, Descartada
validar(dados)                          // agora também exige necessidadeIdentificada (ver 1.7)
criar(clienteId, dados, usuario)
atualizar(clienteId, oportunidadeId, patch, usuario)
encaminhar(clienteId, oportunidadeId, encaminhadaParaId, usuario)   // transição dedicada, como encerrar() em Sinal de Risco
encerrar(clienteId, oportunidadeId, statusFinal, motivoResultado, usuario)
remover(clienteId, oportunidadeId)
listarTodasAtivas(clientes)
valorPotencialTotalAtivo(clientes)
taxaConversao(clientes)                 // convertidas / (convertidas + não convertidas), exclui em andamento e descartadas
tempoMedioEncaminhamentoDias(clientes)  // mesma aproximação de "tempo médio" já usada em RiscoService, mesma limitação
rankingPorUsuario(clientes)             // agrupa por responsavelCSId — usado no indicador "quem gera mais oportunidades"

// Funções de suporte ao card "Impacto Comercial" (ver seção 6) — consultas
// simples sobre uma única lista, sem lógica nova:
ultimaOportunidade(cliente)             // mais recente por dataIdentificacao
ultimaConversao(cliente)                // mais recente com status === 'Convertida'
totalHistorico(cliente)                 // contagem de todas, ativas + encerradas
taxaConversaoCliente(cliente)           // mesmo cálculo de taxaConversao, mas para 1 cliente
```

**Nova dependência**: `OportunidadeService` consome `SolucaoService.listarServicos()`/`listarSolucoesProduto()` para resolver o `tipo` dinâmico das categorias "Nova Solução"/"Serviço" (ver seção 1.2) — mesmo padrão de dependência entre Services já existente (`RiscoService` depende de `OrigemRef`; `ClienteService` depende de `UsuarioService`).

**Nota sobre `valorPotencialPonderado`** (mencionado pelo usuário como indicador futuro, explicitamente não implementado nesta sprint): não incluído na lista acima de propósito — os dois campos que essa função precisaria (`valorPotencial`, `probabilidade`) já existem no modelo desde este design (seção 1.8), então a função pode ser adicionada depois sem qualquer mudança de dado retroativo.

### `DashboardOportunidadeService`
```
gerarPainel(clientes)   // contagens por categoria/status, ranking de tipos, ranking de clientes,
                         // valor potencial total, taxa de conversão, tempo médio de encaminhamento
evolucaoMensal(clientes, meses)   // identificadas/encaminhadas/convertidas por mês, mesmo padrão de DashboardRiscoService
```

Ambos: nunca acessam `localStorage` diretamente; consomem exclusivamente `DataService`/`Storage`.

**Decisão explícita sobre o padrão de 3 Services vs. 2**: Sinal de Risco tem `RiscoService` + `DashboardRiscoService` + `InsightRiscoService` (3 Services); o ROADMAP registra Oportunidades com apenas 2 nomeados. Proponho **não criar `InsightOportunidadeService` separado** — em vez disso, os insights de oportunidade (seção 3.1 abaixo) vivem dentro do próprio `OportunidadeService`, como funções de consulta simples (`temOportunidadeParada`, etc.), consumidas diretamente por `InsightRiscoService.gerarInsightsCliente` (que já tem, desde a v0.10.0, um comentário no código indicando exatamente onde cruzar risco com oportunidade). Isso evita um Service novo cuja única razão de existir seria repetir o padrão por simetria, sem volume de lógica que justifique.

### 3.1 Insights que cruzam Risco e Oportunidade (dependência já anotada no código)

Implementar agora o insight #6 de Sinal de Risco, deixado pendente desde a v0.10.0: "cliente com sinal de risco ativo e oportunidade comercial simultaneamente" — um sinal de alerta de que o CS pode estar identificando valor comercial num cliente que, ao mesmo tempo, está insatisfeito. Vive em `InsightRiscoService.gerarInsightsCliente`, cruzando `RiscoService.listarAtivosPorCliente` com `OportunidadeService.listarAtivasPorCliente`.

---

## 4. Integrações

### 4.1 Timeline
6 novos tipos de evento (mesmo padrão de Sinal de Risco — 4 eventos):
- `oportunidade_identificada`
- `oportunidade_encaminhada`
- `oportunidade_convertida`
- `oportunidade_nao_convertida`
- `oportunidade_descartada`
- `oportunidade_alterada` (mudança de categoria/valor potencial, agrupado por minuto — mesmo padrão de agrupamento já usado para os eventos de informações comerciais da v0.8.0, para não poluir a timeline com um evento por campo)

### 4.2 Página do Cliente
- Nova aba **"Oportunidades"** (11ª aba), mesmo padrão de `riscos.js`: KPIs no topo (ativas, valor potencial total, taxa de conversão do cliente), cards detalhados, modal de criação/edição, modal de encaminhamento dedicado, modal de encerramento dedicado.
- **Destaque visual no cabeçalho** quando há oportunidade ativa — mesmo padrão do badge de Sinal de Risco, mas em verde/dourado (cor de oportunidade, não de alerta) para não competir visualmente com o badge de risco quando os dois coexistirem no mesmo cliente.
- **Cruzamento visual explícito**: se o cliente tiver Sinal de Risco ativo **e** Oportunidade ativa simultaneamente, os dois badges aparecem lado a lado — é uma situação que merece visibilidade, não escondida atrás de abas.

### 4.2.1 Card "Impacto Comercial" (novo, adicionado após aprovação do usuário)

**Decisão de posicionamento**: proponho que este card entre como um **6º card no mesmo grid da "Central de Informações"** (introduzida na v0.8.0 — `renderCentralInformacoes`, hoje com 5 cards: Informações Gerais, Modelo & Licenciamento, Contrato, Serviços Contratados, Soluções Contratadas), em vez de criar uma seção visual separada. Justificativa: "Impacto Comercial" tem exatamente o mesmo propósito que os outros 5 cards — resumo rápido, sem precisar abrir uma aba — e o próprio princípio da v0.8.0 ("qualquer colaborador deve compreender o cliente em menos de um minuto") se aplica igualmente aqui. Criar uma seção nova ao lado quebraria a leitura em grade já estabelecida.

Conteúdo do card, exatamente como especificado:
```
Impacto Comercial
──────────────────────────
Oportunidades ativas       2
Valor Potencial            R$ 4.500/mês
Última oportunidade        12/08/2026
Última conversão           03/03/2026
Taxa de conversão          60%
Total histórico            5 oportunidades
```

Todos os 6 valores vêm diretamente das funções de suporte já listadas em `OportunidadeService` (seção 3) — nenhuma lógica de agregação nova é necessária além do que o Service já expõe.

**Impacto arquitetural**: nenhum Service novo; `renderCentralInformacoes` (em `clientes.js`) passa a chamar `OportunidadeService` da mesma forma que já chama `SolucaoService` hoje — consistente com o padrão já estabelecido de a tela consumir múltiplos Services para montar a grade de cards.

### 4.3 Visão da Carteira
- Nova coluna "Oportunidades", com indicador visual (💰 ou 📈, a definir no wireframe) análogo ao emoji de gravidade de risco, mas usando valor potencial como critério de destaque (ex: oportunidade de alto valor potencial tem ícone diferente de uma sem valor potencial).

### 4.4 Dashboard
Nova seção "Oportunidades CS", mesmo molde da seção de Sinais de Risco (v0.10.0): KPIs (oportunidades ativas, valor potencial total, taxa de conversão, tempo médio de encaminhamento) + 2 gráficos (por categoria, por status).

### 4.5 Dashboard Executivo
KPIs voltados à liderança: valor potencial em oportunidades ativas, taxa de conversão da carteira, ranking "Top CS por oportunidades geradas" (usando `OportunidadeService.rankingPorUsuario`), oportunidades em acompanhamento há mais de X dias sem resultado.

### 4.6 Feed Inteligente
Novo detector `detectarOportunidades(clientes, desde)` adicionado à lista `DETECTORES` do `FeedService` — a arquitetura já foi desenhada para isso desde a v0.6.0 (Meu Dia), confirmado no próprio código. Eventos: oportunidade identificada recentemente, oportunidade em acompanhamento há muito tempo sem resultado (sinal de que precisa de retomada — reflete o novo fluxo revisado: "Em acompanhamento" é o estado esperado após o encaminhamento, então é ali, não em "Encaminhada", que o tempo parado sinaliza atenção).

### 4.7 Meu Dia
Consequência direta de 4.6 — o resumo do dia (`gerarResumoDoDia`) passa a incluir "oportunidades aguardando encaminhamento" como um dos itens listados, no mesmo padrão de "SACs críticos"/"planos vencidos" já existentes.

### 4.8 Pesquisa Global
Indicador visual nos resultados da busca — mesmo padrão já usado para Sinal de Risco (emoji ao lado do nome do cliente), usando um símbolo distinto (proposta: 💰) para não confundir com o emoji de risco.

### 4.9 Preparação para Reuniões (v0.12.0 — apenas estrutura antecipada, não implementação)
Este módulo ainda não existe. A única coisa que a v0.15.0 faz é garantir que **oportunidades e sinais de risco ativos do cliente sejam consultáveis de forma agregada** (o que `listarAtivasPorCliente` de ambos os Services já entrega) — para que, quando "Preparação para Reuniões" for implementada, ela simplesmente consuma essas funções sem precisar de nenhuma adaptação no `OportunidadeService`. Nenhuma tela nova é criada agora.

---

## 5. Indicadores (consolidado das seções 4.4/4.5, para referência única)

| Indicador | Onde aparece |
|---|---|
| Oportunidades ativas (contagem) | Dashboard, Página do Cliente |
| Valor Potencial total em oportunidades ativas | Dashboard, Dashboard Executivo, Página do Cliente (card Impacto Comercial) |
| Taxa de conversão (convertidas / total encerradas, exclui descartadas) | Dashboard, Dashboard Executivo, Página do Cliente (card Impacto Comercial) |
| Tempo médio de encaminhamento | Dashboard, Dashboard Executivo |
| Distribuição por categoria | Dashboard (gráfico) |
| Distribuição por status | Dashboard (gráfico) |
| Ranking de clientes com mais oportunidades ativas | Dashboard Executivo |
| **Ranking de CS por oportunidades geradas** | Dashboard Executivo — depende da decisão da seção 1.6 |
| Oportunidades em acompanhamento sem resultado há mais de X dias | Dashboard Executivo, Feed Inteligente/Meu Dia |
| Última oportunidade / última conversão / total histórico | Página do Cliente (card Impacto Comercial) |
| *(futuro, não implementado nesta sprint)* Valor Potencial Ponderado (`valorPotencial × probabilidade`) | — ver seção 1.8, campos já existem no modelo |

---

## 6. Relatórios

A tela de Relatórios hoje tem 12 relatórios fixos (`relatorios.js`), cada um com exportação CSV. Proponho adicionar **um relatório novo**: "Oportunidades CS por período", com filtro de intervalo de data e status, exportável — seguindo exatamente o padrão dos relatórios existentes (não um módulo de relatório dedicado). Não proponho um relatório de "Oportunidades por CS" separado nesta sprint — o ranking já vive no Dashboard Executivo, e um relatório exportável adicional pode ser avaliado depois do uso real, mesma lógica já aplicada a Sinais de Risco (que também não ganhou relatório dedicado na v0.10.0).

---

## 7. Estrutura preparada para futura integração com CRM

Esta sprint **não implementa** nenhuma integração real com CRM (nenhuma chamada de API externa, nenhum DataSync — explicitamente fora de escopo até v0.13.0). O que este módulo prepara, sem implementar:

- **`oportunidade.origem` no formato `OrigemRef`** já é o mesmo tipo de referência que um futuro `DataSync` precisaria para saber "este registro já existe no CRM, sincronizar apenas o delta" — não precisa de modelagem nova quando o DataSync for priorizado.
- **Campo reservado, não implementado**: proponho já incluir no modelo (seção 1.1) um campo `idExterno: string | null` — hoje sempre `null`, sem nenhuma tela para preenchê-lo, servindo apenas de "gancho" para quando uma sincronização de CRM existir e precisar mapear "esta Oportunidade do Farol é aquele registro X no CRM". Não é funcionalidade nova, é um campo vazio reservado — mesmo espírito do `avatar: null` já reservado em `Usuario` desde a v0.7.0.
- **Nenhuma tela de configuração de CRM é criada** — quando o DataSync existir, ele vai precisar de resolução de conflito (qual valor confiar quando o Farol e o CRM discordam), que é um problema de *sincronização*, não de *modelo de dados*, e por isso não é antecipado aqui.

## 7.1 Avaliação técnica: visualização em Kanban (avaliação solicitada — não implementar nesta sprint)

**Conclusão direta primeiro**: a arquitetura de dados fica naturalmente preparada para o Kanban sem nenhum ajuste adicional — o esforço real está inteiramente na camada de UI/interação, não no modelo ou nos Services. Recomendo **não implementar nesta sprint**, mas por um motivo específico e verificável, não por precaução genérica: explico abaixo.

**O que já está pronto, verificado no código real**: a lista global de Sinais de Risco (`riscos.js`, molde direto para `oportunidades.js`) já opera sobre um array plano de todas as oportunidades da carteira (`todosOportunidades()`, equivalente a `todosSinais()` já existente), sem paginação ou virtualização. Agrupar esse mesmo array por `status` — o que um Kanban precisa — é literalmente `oportunidades.filter(o => o.status === 'Identificada')` repetido para cada coluna. **Nenhuma mudança de modelo de dados, Service ou API é necessária.** A visão em lista e a visão em Kanban podem consumir exatamente as mesmas funções de `OportunidadeService`.

**Onde está o custo real, verificado**: o projeto não tem, hoje, nenhuma biblioteca de drag-and-drop vendorizada (confirmado por busca no código — nenhuma menção a `SortableJS`, `dragula` ou equivalente). Isso deixa duas opções, ambas com trade-offs reais:
1. **Adicionar uma biblioteca de drag-and-drop.** Rompe o padrão do projeto de "100% vendorizado, zero dependência de CDN externo em runtime" (todas as bibliotecas atuais — Chart.js, SheetJS, PapaParse, Font Awesome — foram baixadas e servidas localmente). Adicionar mais uma nessa mesma linha é possível, mas é a primeira vez que o projeto precisaria disso desde sua fundação.
2. **Implementar drag-and-drop nativo do HTML5** (`draggable="true"` + eventos `dragstart`/`dragover`/`drop`). Viável sem dependência nova, mas exige mais código de interação de UI do que qualquer tela já construída no sistema — nenhuma tela hoje tem arrastar-e-soltar, então seria um padrão de interação inédito no projeto, com sua própria superfície de bugs (feedback visual durante o arraste, comportamento em touch/mobile, acessibilidade via teclado).

**Recomendação**: a arquitetura de dados (Services, modelo) fica pronta para o Kanban desde o primeiro dia desta sprint, sem esforço extra — o `OportunidadeService` não precisa saber se é consumido por uma lista ou por um quadro. A decisão de construir a interface de Kanban deveria ser feita depois, como uma sprint de UI isolada e pequena, avaliando primeiro (com uso real da lista) se o time realmente sente falta dessa visualização — nesse momento, escolher entre as duas opções acima com informação real de uso, não como suposição.

---

## 8. Wireframe textual das telas

### 8.1 Nova aba "Oportunidades" — Página do Cliente

```
┌─────────────────────────────────────────────────────────────┐
│ [KPI] Ativas: 2   [KPI] Valor Potencial: R$ 4.500/mês        │
│ [KPI] Taxa de conversão: 60%                                 │
├─────────────────────────────────────────────────────────────┤
│                                    [+ Nova oportunidade]      │
├─────────────────────────────────────────────────────────────┤
│ 💰 Nova Solução — Portal do Aluno                             │
│    Necessidade: Melhorar performance                         │
│    Encaminhada · Valor Potencial: R$ 2.000/mês · Prob.: 60%  │
│    Encaminhada para: Karen Cabral em 12/08/2026               │
│    [Marcar em acompanhamento]  [Registrar resultado]          │
├─────────────────────────────────────────────────────────────┤
│ 💰 Licenciamento — Aumento de alunos/usuários contratados     │
│    Necessidade: Crescimento da operação                      │
│    Identificada · Sem valor potencial estimado                │
│    [Encaminhar]  [Editar]                                    │
└─────────────────────────────────────────────────────────────┘
```

### 8.1.1 Card "Impacto Comercial" — Central de Informações da Página do Cliente

```
┌──────────────────────────────┐
│ 📈 Impacto Comercial          │
│──────────────────────────────│
│ Oportunidades ativas      2   │
│ Valor Potencial     R$ 4.500/mês
│ Última oportunidade  12/08/2026
│ Última conversão     03/03/2026
│ Taxa de conversão         60% │
│ Total histórico   5 oportunidades
└──────────────────────────────┘
```
*(Card renderizado no mesmo grid dos outros 5 cards da Central de Informações — ver seção 4.2.1.)*

### 8.2 Modal "Nova Oportunidade" (criação/edição — campos revisados)

```
┌─ Nova Oportunidade ──────────────────────────────────────────┐
│ Categoria *        [Nova Solução ▾]                          │
│ Tipo / Solução *   [Portal do Aluno (catálogo) ▾]             │
│ Necessidade identificada *   [Melhorar performance ▾]         │
│ Descrição          [_______________________________]         │
│ Valor Potencial     R$ [_______] /mês (opcional)              │
│ Probabilidade       [20%  40%  60%  80%  100%] (opcional)     │
│ Data de identificação  [12/08/2026]                           │
│ Origem (opcional)   Vincular a: [Visita de 10/08 ▾] ou Nenhuma│
│                                                                │
│                              [Cancelar]  [Registrar]          │
└────────────────────────────────────────────────────────────────┘
```
*Nota: quando Categoria = "Nova Solução" ou "Serviço", o campo "Tipo" lista as soluções do Catálogo que o cliente ainda não possui (via `SolucaoService`), em vez de uma lista de texto livre — ver seção 1.2.*

### 8.3 Modal "Encaminhar Oportunidade" (transição dedicada)

```
┌─ Encaminhar Oportunidade ────────────────────────────────────┐
│ Nova Solução — Portal do Aluno                                │
│                                                                │
│ Encaminhar para *   [Karen Cabral (Gerente de Contas) ▾]      │
│ Observações         [_______________________________]        │
│                                                                │
│                              [Cancelar]  [Encaminhar]         │
└────────────────────────────────────────────────────────────────┘
```

### 8.3.1 Modal "Marcar em acompanhamento" (transição intermediária, novo passo do fluxo)

```
┌─ Marcar em Acompanhamento ───────────────────────────────────┐
│ Nova Solução — Portal do Aluno — encaminhada para Karen Cabral│
│                                                                │
│ Observações         [_______________________________]        │
│                                                                │
│                              [Cancelar]  [Confirmar]          │
└────────────────────────────────────────────────────────────────┘
```

### 8.4 Modal "Registrar Resultado" (encerramento dedicado — mesmo padrão de Sinal de Risco)

```
┌─ Registrar Resultado ────────────────────────────────────────┐
│ Nova Solução — em acompanhamento desde 12/08/2026              │
│                                                                │
│ Resultado *    ( ) Convertida  ( ) Não convertida  ( ) Descartada
│ Motivo              [_______________________________]        │
│                                                                │
│                              [Cancelar]  [Registrar]          │
└────────────────────────────────────────────────────────────────┘
```

### 8.5 Nova seção no Dashboard

```
── Oportunidades CS ──────────────────────────────────────────
[KPI] Ativas: 14   [KPI] Valor Potencial: R$ 38.200/mês
[KPI] Taxa de conversão: 42%   [KPI] Tempo médio encaminhamento: 3 dias

┌─ Por categoria ──────────┐  ┌─ Por status ─────────────────┐
│  [gráfico de barras]      │  │  [gráfico de rosca]           │
└───────────────────────────┘  └────────────────────────────────┘
```

### 8.6 Nova seção no Dashboard Executivo

```
── Oportunidades CS ──────────────────────────────────────────
[KPI] Valor em oportunidades ativas: R$ 38.200/mês
[KPI] Taxa de conversão da carteira: 42%
[KPI] Oportunidades sem resultado há +15 dias: 3

┌─ 🏆 Top CS por oportunidades geradas ──────────────────────┐
│ 1. Bianca Weber — 8 oportunidades (3 convertidas)            │
│ 2. Letícia Beulke — 5 oportunidades (2 convertidas)           │
└────────────────────────────────────────────────────────────────┘
```

### 8.7 Indicador na Visão da Carteira (coluna nova)

```
Cliente          | ... | Oportunidades
Beneficência...  | ... | 💰 2 ativas (R$ 4.500/mês)
CPV Educacional  | ... | —
```

### 8.8 Card no Feed Inteligente / Meu Dia

```
┌────────────────────────────────────────────────────────────┐
│ 💰 Oportunidade em acompanhamento há 18 dias sem resultado    │
│    Karen Cabral — Beneficência Portuguesa — Nova Solução      │
│    [Abrir cliente]  [Ver oportunidade]                        │
└────────────────────────────────────────────────────────────────┘
```

---

## 9. Pontos da primeira versão do documento — status: aprovados

Os 5 pontos abaixo, levantados na primeira versão deste documento, foram aprovados sem ressalvas e permanecem válidos, sem alteração nesta revisão:

1. Tratamento de "WhatsApp/E-mail/Ligação" como origem (`contato_direto` com canal livre).
2. "Reunião" como `visita.tipo === 'Reunião'`, não entidade própria nesta sprint.
3. `responsavelCSId` da Oportunidade vem do usuário logado, não do cadastro do cliente.
4. 2 Services (`OportunidadeService`, `DashboardOportunidadeService`), sem `InsightOportunidadeService` separado.
5. 1 relatório novo, adicionado à lista existente de Relatórios, não um módulo dedicado.

## 10. Resumo das alterações desta revisão

| # | Alteração | Impacto na arquitetura | Afeta outros módulos? |
|---|---|---|---|
| 1 | **Categorias reestruturadas**: de 5 categorias comerciais genéricas para `Nova Solução`, `Serviço`, `Projeto`, `Licenciamento`, `Outro` — com as duas primeiras usando `tipo` dinâmico resolvido pelo Catálogo de Soluções, em vez de listas fixas em `DEFAULT_CONFIG`. | `OportunidadeService` ganha uma dependência direta de `SolucaoService` (nova, mas do mesmo tipo de dependência já existente entre outros Services). Nenhum Service precisa ser criado além dos 2 já projetados. | **Sim, ativamente com `SolucaoService` (v0.8.0)**: uma Oportunidade convertida na categoria "Nova Solução"/"Serviço" aponta para o mesmo ID que, se a conversão for confirmada, deveria aparecer em `cliente.cadastro.solucoesContratadas`/`servicosContratados`. Este documento não implementa esse "espelhamento" automático (ficaria fora do princípio "o Farol não é CRM" — a contratação real ainda depende do time comercial), mas a conexão de dados entre os dois módulos passa a existir estruturalmente. |
| 2 | **Campo renomeado**: `valorEstimado` → `valorPotencial`, propagado por todo o documento (modelo de dados, Services, integrações, indicadores, wireframes). | Puramente nominal — nenhuma função, tipo ou regra de negócio muda de comportamento. | Não. |
| 3 | **Novo campo obrigatório**: `necessidadeIdentificada`, lista fechada cadastrável em `DEFAULT_CONFIG` (`necessidadesOportunidade`). | `OportunidadeService.validar()` passa a exigir este campo, além dos já previstos (categoria, tipo/descrição conforme categoria). | Não diretamente — mas é o campo com maior potencial de reuso futuro: qualquer módulo que vier a cruzar "motivo do cliente" com "solução oferecida" (ex: um futuro relatório de padrões de necessidade por segmento) depende deste campo existir desde já. |
| 4 | **Novo campo opcional**: `probabilidade` (20/40/60/80/100), lista fechada em `DEFAULT_CONFIG` (`probabilidadesOportunidade`). Nenhum cálculo implementado nesta sprint. | Nenhum — campo aditivo, puramente estrutural, sem Service ou tela nova exigida por ele isoladamente. | Não nesta sprint. Prepara terreno para um indicador futuro (`valorPotencialPonderado`) sem exigir migração de dado quando essa função for adicionada. |
| 5 | **Fluxo revisado**: de `Identificada → Em avaliação → Encaminhada → Convertida` para `Identificada → Encaminhada → Em acompanhamento → Convertida/Não convertida/Descartada`. | Apenas a lista `statusOportunidade` e os rótulos de tela mudam. Nenhuma transição nova de lógica é exigida — o Service continua permitindo edição livre de status, como já decidido para Sinal de Risco. | **Sim, no Feed Inteligente e no Dashboard Executivo**: o indicador "oportunidade parada há muito tempo sem resultado" agora observa o status "Em acompanhamento" (não mais "Encaminhada") como o estado que indica demora — corrigido nas seções 4.5 e 4.6 deste documento. |
| 6 | **Novo card "Impacto Comercial"** na Página do Cliente, posicionado dentro do grid já existente da Central de Informações (v0.8.0), não como seção separada. | Nenhum Service novo — usa 6 funções de consulta simples já adicionadas a `OportunidadeService` (seção 3). `renderCentralInformacoes` em `clientes.js` passa a consumir mais um Service, no mesmo padrão que já usa `SolucaoService`. | **Sim, diretamente com a Central de Informações (v0.8.0)**: `clientes.js` precisa ser tocado no mesmo ponto que a v0.8.0 já modificou — é uma extensão do trabalho anterior, não um módulo isolado. |
| 7 | **Avaliação técnica do Kanban**, sem implementação. Conclusão: modelo de dados já fica pronto; o custo real está 100% na camada de interação (drag-and-drop), que exigiria uma dependência nova ou um padrão de interação inédito no projeto. Recomendação: não implementar nesta sprint, decidir depois com uso real da lista. | Nenhum — nenhuma linha de código desta sprint muda por causa desta avaliação. | Não. |

## 11. Nenhum novo ponto pendente de aprovação

Diferente da primeira versão deste documento, esta revisão não introduz nenhuma decisão de produto em aberto — todas as 6 alterações pedidas foram diretamente incorporadas ao desenho, com a única proposta de modelagem alternativa sendo a reestruturação de categorias (item 1 da tabela acima), que segue exatamente o espírito do pedido original ("caso exista uma modelagem melhor, proponha").

Aguardo sua aprovação final deste documento revisado para iniciar a implementação da Sprint v0.15.0.
