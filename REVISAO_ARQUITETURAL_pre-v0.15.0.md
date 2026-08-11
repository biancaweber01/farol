# Revisão Arquitetural — Projeto Farol

**Antes da Sprint v0.15.0 (Oportunidades CS)**

Este documento é uma análise técnica da arquitetura atual do Farol frente a todo o roadmap declarado: Meu Dia, Feed Inteligente, Oportunidades CS, Sinais de Risco (já entregue), Relacionamento, Contatos, Mapa da Carteira, Planejamento de Viagens, Preparação para Reuniões, Cliente 360°, Índice de Sucesso do Cliente (ISC), DataSync, Dashboard Executivo e API REST futura.

Nenhum código foi alterado para produzir este relatório. Toda análise foi feita lendo a implementação real (`data-service.js`, `feed-service.js`, `timeline.js`, `clientes.js`, `risco-service.js` e demais Services), não a documentação já escrita sobre eles — a intenção é encontrar o que a documentação anterior pode não ter capturado.

---

## 1. Modelo de dados

### 1.1 Entidade "Pessoa/Usuário" — ausente, e é a lacuna mais importante

Hoje **não existe nenhuma entidade de usuário/pessoa** no sistema. Confirmado em código: `config.usuarioAtual` é uma string única (`'Bianca Weber'`), e `cadastro.responsavelCS`/`cadastro.gerenteContas` no cliente são strings livres, sem vínculo a nenhum registro. Isso funciona hoje porque o sistema pressupõe um único usuário local sem autenticação.

Isso vira um problema real, não hipotético, em pelo menos três itens do roadmap:
- **Oportunidades CS** pede explicitamente "qual CS gera mais oportunidades" — hoje isso só pode ser feito agrupando por string de nome, o que é frágil (basta um erro de digitação ou duas grafias diferentes do mesmo nome para quebrar o ranking, exatamente o tipo de bug que já foi corrigido para *clientes* na importação, mas nunca foi tratado para nomes de pessoas).
- **API REST futura / Login** (Fatia 6 do ROADMAP já reconhece isso) — não há como autenticar ou dar permissão a "alguém" que não existe como registro.
- **Relacionamento/Contatos** — se o roadmap pretende relacionar pessoas do lado do cliente a pessoas do lado do CS, a ausência de uma entidade em qualquer um dos dois lados impede qualquer relacionamento estruturado.

### 1.2 Entidade "Contato" (pessoa do lado do cliente) — ausente

Não existe nenhum campo no cadastro do cliente para pontos focais, contatos, cargos ou canais de comunicação. Isso é pré-requisito explícito para o módulo "Contatos" do roadmap, e também toca "Preparação para Reuniões" (que precisa saber quem vai estar na reunião) e "Cliente 360°" (que deveria mostrar os contatos-chave).

### 1.3 Entidade "Localização" — ausente

Não há latitude/longitude, endereço ou cidade estruturada no cadastro do cliente (só `porte`, `faixaValorMensal`, campos financeiros/comerciais). **"Mapa da Carteira" e "Planejamento de Viagens" não têm como existir sem essa informação.** Isso é dado que precisa ser coletado/importado, não só modelado — vale identificar isso **antes** de a sprint de Mapa da Carteira começar, porque pode virar bloqueio de escopo tardio (descobrir no meio da sprint que a planilha de origem não tem essa coluna).

### 1.4 "Oportunidade" propriamente dita — ausente, mas o padrão para criá-la já está maduro

Cinco sub-coleções já seguem exatamente o mesmo padrão (Visita, SAC, Plano, Anotação, Sinal de Risco): array dentro do cliente, `id` próprio, `criadoEm`, Service dedicado que nunca acessa `localStorage` diretamente, auditoria via `DataService.appendHistorico`. Criar `Oportunidade` como a sexta sub-coleção seguindo esse padrão é baixo risco e está bem coberto pela arquitetura atual — isso é o oposto de um ponto de retrabalho, é o ponto mais maduro do sistema hoje.

O que a documentação de fechamento da v0.10.0 **não verificou com profundidade suficiente**: o pedido original de Oportunidades CS especifica que ela pode nascer "a partir de: Visita, Reunião, WhatsApp, E-mail, Ligação, Teams, SAC, Plano de Ação, Timeline, Relacionamento, Outro" — ou seja, uma oportunidade precisa de um **vínculo de origem** que aponte para um registro de outra sub-coleção (`origemTipo: 'visita'`, `origemId: 'vis_xxx'`). Isso é um relacionamento cross-sub-coleção que **nenhuma entidade hoje tem** (Sinal de Risco tem `planoAcaoId`, que é o único precedente parcial, e resolve só metade do problema: aponta para um ID, mas não tem um `tipo` associado, então não generaliza). Ver seção 2.

### 1.5 "Reunião" como conceito não modelado

O roadmap cita "Reunião" tanto como origem de oportunidade quanto como parte de "Preparação para Reuniões". Hoje `Visita` tem um campo `tipo` que pode conter o valor "Reunião" como string livre, mas não existe uma entidade "Reunião" com participantes, pauta ou vínculo com contatos. Se "Preparação para Reuniões" for tratado como uma visão sobre a mesma tabela de Visitas, funciona; se for uma entidade nova e paralela, há risco real de duplicidade conceitual entre "Visita" e "Reunião" — essa decisão deveria ser tomada **antes**, não durante a sprint correspondente.

## 2. Relacionamentos

### 2.1 O relacionamento que mais precisa ser resolvido agora: vínculo de origem cross-sub-coleção

Esse é o achado de maior impacto para a v0.15.0 especificamente. Hoje, cada sub-coleção do cliente é uma "ilha": `cliente.visitas`, `cliente.sacs`, `cliente.planos`, `cliente.sinaisRisco` não se referenciam entre si, exceto o único caso de `sinalRisco.planoAcaoId`. Esse caso único já revela a fragilidade do padrão: é um ID solto, sem um tipo de entidade associado, então não generaliza para "essa oportunidade nasceu de uma Visita" versus "essa oportunidade nasceu de um SAC" sem um campo adicional (`origemTipo`).

**Recomendação concreta:** definir agora um formato padrão de referência cruzada — `{ origemTipo: 'visita' | 'sac' | 'plano' | 'reuniao' | 'outro', origemId: string | null }` — e usá-lo tanto em Oportunidade quanto (retroativamente, se fizer sentido) no lugar do `planoAcaoId` solto em Sinal de Risco. Não é uma migração grande, mas decidir o formato **antes** de implementar Oportunidades evita ter dois padrões de referência cruzada coexistindo no mesmo sistema.

### 2.2 Cliente ↔ Pessoa (CS) — hoje é string, precisa decidir se vira referência

Ver 1.1. Se `responsavelCS` continuar sendo string livre, o ranking de "qual CS gera mais oportunidades" (pedido explícito da v0.15.0) vai herdar exatamente a mesma classe de bug que a Fatia de Matching resolveu para nomes de cliente — só que para nomes de pessoas, sem que exista hoje um `MatchingService` equivalente para esse caso.

### 2.3 Cliente ↔ Contato — não modelado, mas o padrão de sub-coleção já resolveria

Se "Contato" vier a ser uma sub-coleção do cliente (mesmo padrão de Visita/SAC), o relacionamento é trivial. Onde fica mais delicado é se uma "Reunião" ou "Oportunidade" precisar apontar para *qual contato específico* participou — nesse caso, o relacionamento é Cliente → Contato → (Reunião | Oportunidade), uma referência de dois níveis que o modelo atual nunca precisou fazer.

### 2.4 Histórico como texto livre — relacionamento fraco entre auditoria e entidade de origem

`appendHistorico` grava `{ campo: string, valorAnterior, novoValor }`, onde `campo` é uma string como `"Sinal de risco (Comercial) — status"`. Toda tela que precisa filtrar histórico por tipo de entidade faz isso com `campo.startsWith('Sinal de risco')` (confirmado em `timeline.js`). Isso funciona hoje com 6 tipos de sub-coleção, mas cada nova entidade (Oportunidade, Contato, Reunião) exige inventar um novo prefixo de string e replicar esse padrão de parsing frágil. Não é urgente corrigir agora (baixo custo de manter, mas seria mais robusto ter `{ tipo: 'sinal_risco', entidadeId, campo, valorAnterior, novoValor }` estruturado) — ver priorização na seção 10.

## 3. Arquitetura (DataService, Services, módulos)

### 3.1 O padrão de Service está sólido e comprovadamente extensível

Cinco fatias de arquitetura + duas sprints de funcionalidade (Meu Dia, Sinais de Risco) provaram esse padrão repetidamente: `DataService` (dados) → Service de domínio (regra) → tela (apresentação), sem nenhuma tela acessando `localStorage`. Isso é a maior força do sistema hoje e **não precisa de refatoração** para suportar Oportunidades CS — é literalmente o mesmo padrão de `RiscoService`, com os Services adicionais já pedidos (`OportunidadeService`, `DashboardOportunidadeService`) encaixando-se sem fricção.

### 3.2 `FeedService` é o único agregador multi-fonte com bom desenho; `Timeline` não é

Achado concreto: `FeedService.DETECTORES` é um array de funções puras `(clientes, desde) => eventos[]`, documentado e testado para extensão — adicionar Oportunidades ao Feed é, na prática, escrever uma função e adicioná-la à lista, sem tocar em mais nada.

`timeline.js`, em contraste, tem uma função `eventosDoCliente(cliente)` que faz uma sequência fixa de `.forEach()` sobre cada sub-coleção, uma abaixo da outra, hardcoded. Funcionou para 6 sub-coleções, mas **cada nova entidade de evento (Oportunidade, Contato, Reunião) exige editar essa função central** em vez de "conectar" um módulo novo. Isso é inconsistência real de padrão entre dois módulos que resolvem o mesmo problema (agregar eventos de múltiplas fontes) de formas diferentes.

**Recomendação:** antes de adicionar eventos de Oportunidade à Timeline, extrair o mesmo padrão de "lista de detectores" já usado em `FeedService` para `timeline.js`. É um refactor pequeno e mecânico (mover cada bloco `.forEach()` existente para uma função nomeada e empurrar para um array), não uma reescrita, e evita que a 7ª sub-coleção (depois viria Contato, Reunião) precise do mesmo tratamento manual pela quarta ou quinta vez.

### 3.3 Duplicação de cálculo em `RiscoService`

Achado pontual de código, não de design: `clientes.js` chama `RiscoService.listarAtivosPorCliente(c)` e depois `RiscoService.gravidadeMaximaAtiva(c)` na mesma função (`buildRows`), e `gravidadeMaximaAtiva` internamente **recalcula** `listarAtivosPorCliente` de novo. Para 67 clientes isso é imperceptível; é um padrão que vale observar se `OportunidadeService`/`DashboardOportunidadeService` repetirem. Ver recomendação de baixa prioridade na seção 10.

### 3.4 `DataService` ainda é síncrono — a barreira real antes de qualquer API REST

Isso já está corretamente identificado no `ROADMAP.md` (Fatia 5), então não é um achado novo, mas merece reafirmação aqui porque o pedido menciona API REST explicitamente: hoje `Storage.getClientes()` retorna um array direto, não uma Promise. Qualquer tela que fizer `const clientes = Storage.getClientes()` sem `await` quebra no dia em que `DataService` passar a chamar `fetch()` de verdade. **Isso não bloqueia a v0.15.0**, mas quanto mais telas/Services forem escritos no estilo síncrono atual, maior o volume de código a revisar quando a Fatia 5 acontecer. Não é urgente mudar agora — é urgente **não perder de vista**.

## 4. Timeline — eventos futuros não previstos

Eventos que o roadmap já implica e que a Timeline (no padrão atual, hardcoded) vai precisar suportar, mas ainda não tem ganchos para:
- Oportunidade criada / encaminhada ao Gerente de Contas / status alterado / valor atualizado / convertida em venda / não convertida (6 eventos, tamanho comparável a Sinal de Risco).
- Contato adicionado/removido/atualizado (se Contato for modelado como sub-coleção).
- Reunião agendada/realizada (se for entidade própria e não uma variação de Visita).
- Evento de ISC alterado (se o Índice de Sucesso do Cliente for uma métrica calculada, provavelmente segue o padrão já usado para Farol/Health Score, que está bem resolvido).

Nenhum desses é tecnicamente difícil de adicionar — o ponto é que, se a extração do padrão de "detectores" (3.2) não acontecer antes, cada um desses vai exigir tocar na mesma função central `eventosDoCliente`, aumentando o risco de conflito/erro a cada sprint nova que tocar nesse arquivo.

## 5. Dashboard — suporta os módulos atuais, mas por replicação manual

`dashboard.js` hoje tem 36KB e já mistura: KPIs gerais, gráficos de Farol/Health, seção completa de Sinais de Risco (v0.10.0), e Dashboard Executivo com seus próprios KPIs/rankings. O padrão usado para adicionar a seção de Sinais de Risco (`DashboardRiscoService.gerarPainel()` chamado uma vez, resultado usado em KPIs + 2 gráficos) é limpo e replicável — Oportunidades CS deveria seguir exatamente esse molde com `DashboardOportunidadeService.gerarPainel()`, o que a arquitetura já pedida na v0.15.0 confirma.

O ponto de atenção real: **`dashboard.js` está se tornando um arquivo monolítico.** Cada sprint de funcionalidade adicionou HTML e lógica de gráfico diretamente dentro dele, em vez de um módulo próprio. Com Oportunidades CS, Relacionamento, ISC e Mapa da Carteira todos pedindo espaço no Dashboard e no Dashboard Executivo, esse arquivo pode crescer bem além dos 36KB atuais, dificultando manutenção (não é um problema de performance de runtime, é um problema de manutenibilidade do código-fonte). Isso está coerente com a Fatia 4 do ROADMAP ("DashboardService" planejado), mas o ritmo de crescimento sugere que essa fatia deveria ser adiantada, não deixada para depois de mais 2-3 módulos.

## 6. Performance

### 6.1 Persistência reescreve o blob inteiro a cada operação

Medido diretamente: com 67 clientes e dados mínimos, o blob salvo em `localStorage` já tem ~120KB. `DataService._persist()` faz `localStorage.setItem(DB_KEY, JSON.stringify(_db))` — **serializa e regrava toda a base a cada chamada**, mesmo que a operação tenha alterado um único campo de um único sub-item de um único cliente. Isso é aceitável hoje (67 clientes, poucas interações reais). **Não é aceitável indefinidamente**: cada nova sub-coleção (Oportunidade, Contato) e cada sprint de dados reais aumenta esse blob, e o custo de `JSON.stringify` de uma estrutura profundamente aninhada cresce de forma não-linear com uso real (centenas de visitas/SACs/oportunidades por cliente, multiplicados pela carteira toda).

### 6.2 Agregações "escaneiam tudo, sempre"

Confirmado em três lugares independentes: `FeedService.gerarFeed()` roda 11 detectores, cada um iterando toda a carteira filtrada (e sub-coleções dentro de cada cliente); `Timeline.renderGlobal()` monta um array de eventos de **todos** os clientes antes de cortar para 150; `Visão da Carteira.buildRows()` chama `Health.calcular()` e `RiscoService.listarAtivosPorCliente()` para cada uma das 67 linhas a cada render. Isso é O(carteira × sub-itens × número de agregações), recalculado do zero a cada navegação de tela. Funciona hoje porque os números são pequenos. Cada sub-coleção nova soma mais iterações ao mesmo padrão.

**Isto se torna um gargalo real, não hipotético**, no momento em que a carteira crescer (algumas centenas de clientes) ou quando a base de demonstração for populada com histórico real (o próprio `RELEASE_NOTES_v0.5.0.md` já registra que a base de demo está artificialmente vazia — no dia em que não estiver mais, esse padrão vai sentir o peso).

### 6.3 Nenhum uso de memoização ou cache dentro de um mesmo ciclo de render

Ponto ligado a 3.3 e 6.2: como nada é cacheado, mesmo dentro de uma única renderização de tela, funções como `Health.calcular(cliente)` podem ser chamadas mais de uma vez para o mesmo cliente em módulos diferentes que se combinam numa mesma tela (Carteira, Dashboard). Não há evidência de um caso concreto de recomputação cara hoje (o cálculo de Health Score é barato), mas o padrão de "sempre recalcular, nunca cachear" é o mesmo em todo lugar, e alguns cálculos futuros (ISC, se envolver agregação de múltiplas fontes) podem não ser tão baratos quanto os de hoje.

## 7. Escalabilidade / preparação para servidor e API REST

### 7.1 O que já está bem preparado

Confirmado lendo o próprio `ROADMAP.md` e validando contra o código: a cadeia Tela → Storage → Service → DataService está de fato respeitada em tudo que foi construído desde a Fatia 1. Trocar a implementação interna de `DataService` por chamadas HTTP, mantendo a mesma assinatura de função, é estruturalmente viável sem tocar nas telas — **exceto pelo problema de sincronicidade já identificado (7.2)**.

### 7.2 Sincronicidade é a única barreira estrutural real

Já coberto em 3.4. Vale reforçar aqui, na seção certa: isso é o único item que **de fato impede** a Fatia 5 (API REST) de começar sem retrabalho amplo. Qualquer sprint nova que adicionar mais chamadas síncronas a `Storage`/`DataService` (o que toda sprint até agora fez) aumenta o volume de código a revisitar quando essa fatia acontecer. Recomendo decidir agora se vale introduzir `async`/`await` de forma preventiva nos Services novos (Oportunidade) mesmo antes da Fatia 5 formal — ver seção 10.

### 7.3 Modelo de "um único blob" não escala para múltiplos usuários reais

Mesmo com um backend real, o modelo atual (um documento JSON gigante com todos os clientes) não é o formato natural de uma API REST multi-usuário (que normalmente pagina, filtra e autoriza por registro). Migrar para "clientes como entidades independentes com paginação" é uma mudança de modelo mental, não só de implementação — vale ter isso em mente ao desenhar a Fatia 5, para não assumir que é "só trocar `localStorage` por `fetch`".

### 7.4 DataSync — dependência dupla ainda não resolvida

O ROADMAP já registra que `MatchingService`/`AliasService` foram desenhados para reutilização pelo DataSync. Isso continua verdadeiro. O que ainda não está desenhado (e não precisa ser agora, mas vale nomear): se o DataSync um dia sincronizar Oportunidades/Contatos de um CRM externo, o mesmo problema de "qual cliente é este" que o Matching resolveu para nomes de cliente vai se repetir para "qual contato é este" e "qual oportunidade é esta" — potencialmente precisando de um matching próprio para cada entidade nova.

## 8. Consistência entre módulos

### 8.1 Nomenclatura: PT-BR consistente, mas com uma inconsistência real de escopo a confirmar

Sinais de Risco tem 3 Services (`RiscoService`, `DashboardRiscoService`, `InsightRiscoService`) enquanto o pedido original de Oportunidades CS especifica só 2 (`OportunidadeService`, `DashboardOportunidadeService`), sem "Insight" dedicado. Isso é uma decisão do pedido, não um erro, mas vale confirmar explicitamente antes de implementar: Oportunidades não vai gerar insights automáticos (ex: "cliente com oportunidade parada há muito tempo sem encaminhamento")? Se vier a gerar, o padrão de 3 Services deveria se repetir por consistência com o que já existe.

### 8.2 Padrão de tela para sub-coleção está bem consolidado

`visitas.js`, `sacs.js`, `planos.js`, `riscos.js` seguem a mesma estrutura (lista global + aba do cliente + modal de criação/edição + KPIs). Uma futura `oportunidades.js` que copiar esse molde vai naturalmente ficar consistente com o resto do sistema — isso é uma força, não um risco.

### 8.3 Inconsistência real: onde a lógica de agregação mora

Já coberto em 3.2/5: `FeedService` centraliza detectores; `Timeline` tem lógica hardcoded; `Dashboard` tem `DashboardRiscoService` separado mas o HTML/gráficos ainda vivem dentro do arquivo monolítico `dashboard.js`. Três padrões diferentes para o mesmo tipo de problema (agregar múltiplas fontes de dados do cliente). Não é urgente unificar tudo antes da v0.15.0, mas cada sprint que não unifica aumenta o custo de eventualmente fazê-lo.

### 8.4 Navegação: nenhuma inconsistência estrutural encontrada

Todas as rotas seguem o mesmo padrão de registro em `app.js` (`{ id, label, icon, section }`), e o roteador despacha de forma uniforme. Não há nada a corrigir aqui.

## 9. Roadmap — ordem recomendada

A ordem declarada no pedido (Meu Dia → Feed → Oportunidades CS → Sinais de Risco → Relacionamento → Contatos → Mapa → Viagens → Preparação de Reuniões → Cliente 360° → ISC → DataSync → Dashboard Executivo → API REST) já foi parcialmente executada fora dessa ordem (Sinais de Risco foi entregue antes de Oportunidades CS, o que é o motivo desta revisão agora). Avaliando o que resta:

- **Contatos antes de Relacionamento, não depois.** "Relacionamento" (histórico de interações/qualidade do vínculo) faz mais sentido modelado *sobre* Contatos (interação **com alguém**) do que ao contrário. Fazer Relacionamento primeiro corre o risco de modelar interações sem uma pessoa associada, e depois ter que retrofit quando Contatos existir.
- **Cliente 360° deveria vir depois de Contatos, Relacionamento e ISC, não antes** — 360° é essencialmente "uma tela que agrega tudo que já existe". Construí-la antes desses módulos existirem significa construí-la duas vezes.
- **Mapa da Carteira e Planejamento de Viagens dependem um do outro** e ambos dependem de Localização (1.3) — fazem sentido como uma sprint conjunta ou em sequência imediata, não separados pelo roadmap inteiro.
- **ISC deveria vir depois de Oportunidades CS e Sinais de Risco** (já entregues) e de Relacionamento — se o Índice de Sucesso do Cliente é uma métrica composta (nos moldes do Health Score, que já combina 8 componentes), ele provavelmente vai querer incorporar sinais de risco, oportunidades e qualidade de relacionamento como insumos. Construí-lo antes desses módulos existirem significa recalcular o índice depois.
- **API REST (Fatia 5) e DataSync são a base de tudo que envolve dados externos** — dado que o modelo ainda é 100% síncrono (7.2), recomendo revisitar a decisão de adiar essa fatia indefinidamente. Não precisa ser feita agora, mas cada módulo novo que não pensa em assincronicidade aumenta o custo de fazê-la depois.

**Recomendação de reordenação:** Oportunidades CS (em andamento) → Contatos → Relacionamento → ISC → Mapa da Carteira + Planejamento de Viagens (conjunta) → Preparação para Reuniões → Cliente 360° → DataSync → API REST/Dashboard Executivo (v2, se houver evolução além do que já existe).

## 10. Melhorias arquiteturais — o que eu faria agora, antes de Oportunidades CS

### Alta prioridade

1. **Definir o formato padrão de referência cruzada entre sub-coleções** (`origemTipo` + `origemId`) antes de implementar `Oportunidade.origem`. Sem isso, o primeiro uso real desse padrão (Oportunidades) vai improvisar um formato que depois pode precisar ser revisitado quando Contatos/Reuniões também precisarem referenciar outras entidades.
2. **Decidir agora, por escrito, se `responsavelCS`/`gerenteContas`/`usuarioAtual` continuam sendo strings livres ou passam a ser uma entidade `Pessoa`.** Essa decisão impacta diretamente o ranking "qual CS gera mais oportunidades" pedido na v0.15.0 — se for adiada, o ranking nasce com o mesmo tipo de fragilidade que o Matching de clientes precisou corrigir depois.
3. **Confirmar a fonte de dados de Localização e Contato antes de iniciar Mapa da Carteira/Contatos**, não durante. Se a planilha de origem atual não tem essas colunas, essa é uma dependência de dados, não só de código, e pode virar bloqueio tardio de sprint.

### Média prioridade

4. **Extrair o padrão de "lista de detectores" (já usado em `FeedService`) para `timeline.js`**, antes de Oportunidades adicionar mais eventos a essa tela. É um refactor pequeno e mecânico, não uma reescrita.
5. **Modularizar `dashboard.js`** — extrair a seção de Sinais de Risco (já existente) e a futura seção de Oportunidades para arquivos próprios (`dashboard-riscos-ui.js`, `dashboard-oportunidades-ui.js`), mantendo `dashboard.js` como orquestrador. Evita que o arquivo continue crescendo de forma monolítica a cada sprint.
6. **Avaliar assincronicidade preventiva nos Services novos** (Oportunidade) — não implementar a Fatia 5 inteira agora, mas considerar escrever `OportunidadeService` já com `async`/`await`, mesmo operando sobre um `DataService` ainda síncrono, para reduzir o volume de código a revisitar quando a Fatia 5 acontecer de fato.

### Baixa prioridade

7. **Eliminar a duplicação de cálculo em `RiscoService.gravidadeMaximaAtiva`** (rechama `listarAtivosPorCliente` internamente) — replicar isso com cuidado em `OportunidadeService` para não repetir o mesmo padrão.
8. **Considerar estruturar `historico` com um campo `tipo` além do `campo` de texto livre** — reduziria a fragilidade de parsing por prefixo de string usada hoje na Timeline. Não é urgente porque o padrão atual não quebrou nada até aqui, mas cada nova entidade que precisa filtrar histórico paga o mesmo custo de manutenção.
9. **Avaliar memoização pontual de cálculos repetidos dentro do mesmo render** (ex: `Health.calcular`, `RiscoService.listarAtivosPorCliente`) se e quando a carteira crescer o suficiente para o custo se tornar perceptível — não há evidência de que seja um problema real hoje, é uma prevenção.

---

## Conclusão: a arquitetura está pronta para continuar evoluindo?

**Sim, com uma ressalva pontual.** A arquitetura de Services (`DataService` → Service de domínio → tela) está madura, comprovada em 5 fatias e 2 sprints de funcionalidade completa, e não precisa de refatoração para suportar Oportunidades CS especificamente — o padrão de sub-coleção + Service + tela já é exatamente o que a v0.15.0 precisa, e vai funcionar bem no primeiro uso.

A ressalva: **os itens de Alta Prioridade (1, 2, 3) não são refatoração de código existente — são decisões de modelagem que ainda não foram tomadas**, e a v0.15.0 é o primeiro módulo que vai expor a ausência delas de forma concreta (referência cruzada de origem, e o ranking de CS por nome de string). Recomendo resolver esses três pontos **antes** de escrever o modelo de dados de Oportunidade, não durante — são decisões de poucas horas de discussão, mas caras de desfazer depois se a sprint inteira for construída sobre a decisão errada.

Os itens de Média e Baixa prioridade (4 a 9) são melhorias reais, mas nenhum deles bloqueia o início da v0.15.0 — podem ser feitos em paralelo ou logo depois, sem risco de retrabalho maior do que já existe hoje.

**Não recomendo uma pausa para refatoração ampla antes da v0.15.0.** Recomendo uma sessão de decisão (não de código) sobre os 3 itens de alta prioridade, e então seguir para a implementação de Oportunidades CS já com essas decisões tomadas.
