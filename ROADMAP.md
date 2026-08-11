# Roadmap — Farol (Central de Gestão Customer Success)

Este documento acompanha a evolução planejada da arquitetura do sistema. A estratégia é sempre incremental: cada fatia é implementada, testada e validada antes de avançar para a próxima. Nenhuma fatia reescreve módulos inteiros sem necessidade.

**Renumeração oficial:** a numeração de versões deste projeto foi revisada para refletir a estratégia real do produto, e não mais a ordem cronológica em que cada sprint foi implementada. A tabela abaixo é a referência oficial; `CHANGELOG.md` já reflete esta numeração em todas as entradas.

| Versão | Conteúdo | Status |
|---|---|---|
| v0.5.0 Preview | Rebranding "Farol" + polimento de qualidade | ✅ Concluída |
| v0.6.0 | Meu Dia / Feed Inteligente | ✅ Concluída |
| v0.7.0 | Preparação Estrutural (Entidade Usuário, OrigemRef) | ✅ Concluída |
| v0.8.0 | Evolução da Página do Cliente (Central de Informações) | ✅ Concluída |
| v0.9.0 | Central de Informações do Cliente (enriquecimento de cadastro e qualidade de dados) | ✅ Concluída |
| v0.9.1 | Mecanismo de Seed Data (carga inicial de dados padrão) | ✅ Concluída |
| v0.9.2 | Sincronização de Dados Mestres (reescrita arquitetural da importação) | ✅ Concluída |
| v0.9.3 | Cliente 360° | 🔲 Em pausa (plano aprovado, implementação não iniciada) |
| v0.9.4 | Identidade Visual alinhada ao Ecossistema Lyceum | ✅ Concluída |
| v0.9.5 | Identidade Visual Lyceum, Etapa 2 (aplicação real + responsividade) | ✅ Concluída |
| v0.9.6 | Refinamento Visual, Etapa 3 (hierarquia, contraste e peso visual) | ✅ Concluída |
| v0.9.7 | Refinamento Visual 2.0 — Composição Estrutural (P0+P1) | ✅ Concluída |
| v0.10.0 | Sinais de Risco | ✅ Concluída |
| v0.10.1 | Auditoria Completa / Regressão Sistêmica (sobre a v0.10.0) | ✅ Concluída |
| v0.11.0 | Relacionamento (Contatos, Cadência, Reuniões) | 🔜 Planejada |
| v0.12.0 | Preparação para Reuniões | 🔜 Planejada |
| v0.13.0 | DataSync | 🔜 Planejada (fora de escopo até nova instrução) |
| v0.14.0 | Produtividade e UX | 🔜 Planejada |
| v0.15.0 | Oportunidades CS | 🔜 Planejada (renumerada — ver nota abaixo) |

**Nota sobre a renumeração de Oportunidades CS**: a v0.9.0 estava originalmente reservada para o módulo de Oportunidades CS. Por decisão explícita de produto, a v0.9.0 foi redirecionada para uma segunda sprint de enriquecimento da Central de Informações do Cliente (campos adicionais, aliases de importação, Resumo Executivo consolidado — sem Oportunidades CS, sem novos dashboards, sem inteligência artificial, todos explicitamente fora de escopo dessa sprint). Oportunidades CS passa a ser **v0.15.0**, posicionada depois das demais versões planejadas (v0.11.0 a v0.14.0) porque depende de decisões de modelagem ainda não tomadas (se `responsavelCS` migra para referência obrigatória a `Usuario`; se "Reunião" é entidade própria, decisão da v0.11.0) — as versões entre v0.11.0 e v0.14.0 não têm essa mesma dependência bloqueante.

**Nota sobre a ordem real de implementação:** por decisão de produto, Sinais de Risco (v0.10.0) e sua auditoria (v0.10.1) foram implementadas **antes** da Preparação Estrutural (v0.7.0), da Evolução da Página do Cliente (v0.8.0) e da série de sprints de Central de Informações (v0.9.0, v0.9.1, v0.9.2, v0.9.4, v0.9.5, v0.9.6, v0.9.7). A numeração reflete onde cada entrega se encaixa na estratégia do produto, não a ordem cronológica de construção — isso é intencional e está documentado em cada entrada do `CHANGELOG.md`. A v0.9.3 (Cliente 360°) foi deliberadamente pausada antes de qualquer implementação, para que a v0.9.2 (Sincronização de Dados Mestres) fosse resolvida primeiro — o usuário identificou essa correção como base necessária para todas as próximas versões. As v0.9.4, v0.9.5, v0.9.6 e v0.9.7 (Identidade Visual, em quatro etapas) foram intercalações adicionais durante essa mesma pausa, antes da v0.9.3 ser retomada.

## Visão de arquitetura final

```
Telas (dashboard, clientes, visitas, sacs, planos, riscos, timeline, agenda,
       farol, health-ui, insights-ui, relatorios, importador, configuracoes)
        │
        │  (nenhuma tela acessa localStorage ou dados brutos diretamente)
        ▼
Services de domínio
  ✅ implementados: ClienteService, VisitaService, SacService, PlanoService,
                     AnotacaoService, DocumentoService, ConfiguracoesService,
                     AliasService, FeedService, RiscoService,
                     DashboardRiscoService, InsightRiscoService, UsuarioService,
                     SolucaoService
  ✅ auxiliar (puro, não acessa DataService): MatchingService, OrigemRef
  ✅ inicialização (roda dentro do DataService, antes de qualquer tela existir):
                     SeedDataService — mecanismo de carga inicial de dados
                     padrão (Seed Data), extensível a novas categorias sem
                     alterar a chamada feita pelo DataService
  🔜 planejados: HealthScoreService, InsightsService, DashboardService,
                 AgendaService, TimelineService, RelatorioService,
                 ImportacaoService, OportunidadeService, ContatoService,
                 ReuniaoService, DataSync
                 (DataSync fora de escopo até nova instrução)
        │
        │  (regras de negócio vivem aqui; nenhum Service acessa localStorage)
        ▼
DataService (porta única de leitura/gravação — hoje localStorage, no
             futuro possivelmente uma API REST, sem alterar nada acima)
        │
        ▼
localStorage (implementação interna atual)
```

## Status por versão

### ✅ Fatia 0 — Estabilização (concluída, anterior ao versionamento formal)
Auditoria completa do projeto existente + correção dos bugs encontrados (modal-dentro-de-modal, listas globais não atualizando, importação não sincronizando cadastro, leitura de xlsx com API depreciada, slider órfão em Configurações). Base estável antes de iniciar a introdução de Services.

### ✅ Fatia 1 — DataService + ClienteService (concluída e validada, anterior ao versionamento formal)
- `DataService` criado como porta única de dados para a entidade Cliente (cadastro, snapshots, histórico, sub-coleções).
- `ClienteService` criado como camada de regras de negócio de cliente, consumindo exclusivamente o `DataService`.
- `Storage` transformado em fachada de compatibilidade: delega tudo que é cliente para `ClienteService`/`DataService`, preservando os mesmos nomes de função para não exigir alteração nas telas existentes.
- Config, meta (histórico de importações) e filtros favoritos permanecem servidos diretamente por `Storage` — ainda não migrados, propositalmente fora do escopo desta fatia.
- Sub-coleções do cliente (visitas, SACs, planos, anotações, documentos) permanecem com sua lógica de composição em `Storage`, mas já delegam a persistência ao `DataService` (`addSubItem`/`updateSubItem`/`deleteSubItem`).

### ✅ Fatia 2 — Services de sub-coleções (concluída e validada, anterior ao versionamento formal)
- `VisitaService`, `SacService`, `PlanoService`, `AnotacaoService` criados, cada um consumindo exclusivamente o `DataService`.
- `Storage` passou a delegar `addVisita`/`addSac`/`addPlano`/`addComentarioPlano`/`addAnotacao` (e demais funções dessas quatro entidades) para os Services correspondentes, preservando nomes e assinaturas.
- Documentos ficou de fora desta fatia por decisão deliberada — resolvido na Fatia 3.

### ✅ Fatia 3 — DocumentoService + ConfiguracoesService (concluída e validada, anterior ao versionamento formal)
- `DocumentoService` criado, fechando a organização de todas as sub-coleções do cliente (Visita, SAC, Plano, Anotação, Documento) em Services próprios.
- `ConfiguracoesService` criado, cobrindo Configurações (pesos do Health Score, domínios), Meta (histórico de importações) e Filtros Favoritos.
- **`Storage` não acessa `localStorage` em nenhum ponto a partir desta fatia** — é 100% fachada de compatibilidade.

### ✅ Correção crítica — Matching robusto de clientes na importação (concluída e validada, anterior ao versionamento formal)
- Bug de duplicação de clientes na importação (nomes com acento, truncados ou abreviados gerando clientes duplicados) corrigido.
- `MatchingService` criado: matching em 3 etapas (alias → nome normalizado → fuzzy com Levenshtein), com zona cinzenta que gera conflito para revisão manual em vez de decidir por adivinhação.
- `AliasService` criado: memoriza vínculos manuais entre nome de origem e cliente, para que a mesma dúvida nunca precise ser resolvida de novo.
- Tela de resolução de conflitos lado a lado, integrada ao fluxo de importação.
- Ver `CHANGELOG.md` para detalhes completos de causa raiz, solução e limitações conhecidas.

### ✅ v0.5.0 Preview — Sprint de polimento: primeira versão candidata para demonstração interna (concluída e validada)
- Rebranding completo "CS Lyceum" → **Farol**, com identidade visual, versão no rodapé da sidebar e nova aba "Sobre" em Configurações.
- Correção de bug visual sistemático nas abas do sistema (borda indesejada) e de ícone quebrado na sidebar (auditoria de 100% dos ícones usados).
- Padronização de exibição do segmento "Revelante"→"Relevante" (sem alterar o dado real), estados vazios de tabela, redundância de texto em Insights, e inputs de arquivo nativos.
- Documentação de suporte à demonstração: `RELEASE_NOTES_v0.5.0.md`, `CHECKLIST_TESTES_v0.5.0.md`, `MANUAL_RAPIDO_v0.5.0.md`.
- Nenhuma funcionalidade nova, regra de negócio ou decisão arquitetural foi alterada nesta sprint — ver CHANGELOG para a lista completa.

### ✅ v0.6.0 — "Meu Dia" (tela inicial + Feed Inteligente) (concluída e validada)
- `FeedService` criado: novo Service de domínio dedicado, concentrando toda a inteligência de detecção, agrupamento, deduplicação e priorização de eventos relevantes da carteira do usuário.
- 10 detectores de evento implementados (farol, Health Score, sem contato, sem visita, SACs, planos, visitas, cliente crítico, estratégico sem plano, cadastro/responsável alterado, importações), com arquitetura explicitamente desenhada para receber novas categorias sem alterar código existente.
- Nova tela "Meu Dia" (rota `meu-dia`), definida como tela inicial do sistema. `Minha Carteira` permanece intocada, coexistindo como rota separada no menu.
- **"Follow-ups" e "Oportunidades CS" foram deixados de fora desta entrega por decisão explícita** — não existem no modelo de dados atual. Ver v0.15.0 abaixo.
- Bug real de lógica corrigido durante a implementação (detector de "sem visita" tratando "nunca visitado" como não relevante). Ver `CHANGELOG.md` para detalhes completos, incluindo limitações conhecidas (ex: mudança de responsável que retira um cliente da carteira do usuário não gera evento visível para esse usuário).

### ✅ v0.7.0 — Preparação Estrutural: Entidade Usuário + Padrão de Referência de Origem (concluída e validada)
- Implementa os itens de Alta Prioridade 1 e 2 do `REVISAO_ARQUITETURAL_pre-v0.15.0.md`, sem alterar nenhuma tela ou regra de negócio existente.
- `UsuarioService` criado, com a coleção `usuarios` no `DataService`, populada a partir dos 7 nomes reais já usados como `responsavelCS`/`gerenteContas` no seed. Novo campo `cadastro.responsavelCSId` vincula automaticamente o cliente ao usuário correspondente (preenchido na criação, na atualização de cadastro, e retroativamente nos 67 clientes do seed) — o campo de texto `responsavelCS` continua sendo a fonte usada por toda tela, sem alteração.
- `OrigemRef` criado como utilitário puro (`{ tipo, id }` ou `null`), documentado como o padrão a ser reutilizado por Oportunidades, Sinais de Risco, Timeline, Preparação para Reuniões e Cliente 360°. Aplicado imediatamente em `RiscoService`: `sinal.origem` é preenchida automaticamente a partir de `planoAcaoId`, em paralelo ao campo antigo (que não foi removido).
- Ver `CHANGELOG.md` para o detalhamento completo, incluindo as limitações desta etapa (busca de usuário por nome é exata, não fuzzy; `config.usuarioAtual` ainda não usa a entidade `Usuario`).

### ✅ v0.8.0 — Evolução da Página do Cliente (Central de Informações) (concluída e validada)
- Transforma a Página do Cliente na principal fonte de consulta do CS, sem criar um módulo novo — reorganiza a tela existente.
- `SolucaoService` criado: CRUD do Catálogo de Soluções (fusão de "Serviços Contratados" e "Soluções Contratadas" do pedido original, diferenciados só pela categoria), cadastrável em Configurações sem alteração de código.
- Novos campos de cadastro: `nomeOficial`, `sigla`, `cidade`, `uf`, `modelo` (Cloud/On Premise), `licenciamento` (array), `contrato`, `servicosContratados`, `solucoesContratadas` — todos com defaults aplicados retroativamente, sem sobrescrever dado existente.
- Central de Informações na Página do Cliente (5 cards) + 2 modais dedicados (Editar Informações Comerciais, Gerenciar Soluções) + nova aba "Catálogo de Soluções" em Configurações.
- Integrações: Timeline (3 eventos agrupados) e Dashboard Executivo (8 KPIs + 2 gráficos comerciais).
- **Preparação estrutural para Oportunidades (v0.15.0), sem inteligência implementada** — os 6 exemplos de identificação de oportunidade citados no pedido original são consultas triviais sobre os campos criados nesta sprint, mas nenhuma lógica de detecção foi escrita.
- Bug real pré-existente corrigido de passagem: `createCliente` não incluía `sinaisRisco: []` desde a v0.10.0 — nunca fora notado até esta sprint testar "criar cliente novo → sinal de risco" explicitamente.
- Ver `CHANGELOG.md` para o detalhamento completo.

### ✅ v0.9.0 — Central de Informações do Cliente: enriquecimento de cadastro e qualidade de dados (concluída e validada)
- Segunda sprint sobre a Central de Informações introduzida na v0.8.0 — acrescenta campos que a v0.8.0 ainda não cobria (`nomeCurto`, `contrato.proximaRenovacao`, select de UF com as 27 UFs do Brasil), sem criar módulo novo.
- **Importação estendida** para reconhecer automaticamente Cidade, UF, Modelo, Quantidade de Alunos, Status/Datas de Contrato e Serviços/Soluções Contratados, com aliases para nomes de coluna equivalentes (ex: "Município" para Cidade, "Ambiente" para Modelo) — incluindo resolução de nomes de serviço/solução em texto livre para os IDs já existentes no Catálogo, sem nunca criar solução nova durante a importação.
- **Resumo Executivo reescrito** para consolidar em um único lugar informações comerciais, sinais de risco ativos, principais anotações, última visita e última reunião, e próximos compromissos — sem exigir navegação por outras abas.
- **Dois bugs reais e pré-existentes encontrados e corrigidos durante a revisão de qualidade e UX pedida nesta sprint**: (1) ambiguidade de coluna no importador entre "Modelo de Atendimento" e o novo campo "Modelo" (Cloud/On Premise); (2) o menu de navegação mobile estava completamente não funcional desde sprints muito anteriores — o botão existia no HTML, mas nunca teve CSS nem JavaScript que o conectassem à sidebar, deixando a navegação inacessível em qualquer tela ≤900px de largura.
- **Explicitamente fora de escopo desta sprint, por pedido**: módulo de Oportunidades CS (ver v0.15.0), novos dashboards, e qualquer inteligência artificial sobre os campos novos.
- Ver `CHANGELOG.md`, `RELEASE_NOTES_v0.9.0.md` e `RELATORIO_FINAL_SPRINT_v0.9.0.md` para o detalhamento completo.

### ✅ v0.9.1 — Mecanismo de Seed Data: carga inicial de dados padrão (concluída e validada)
- Resolve uma lacuna real: o Catálogo de Soluções (v0.8.0) nascia com apenas os 3 Serviços originais — nenhum Plugin ou Add-on padrão do ecossistema Lyceum era pré-cadastrado.
- **`data/seed-defaults.js` (novo)**: dados puros dos itens padrão do produto, separados de `data/seed.js` (dados da planilha real de clientes). 19 itens nesta versão: 3 Serviços + 7 Plugins + 9 Add-ons.
- **`SeedDataService` (novo Service)**: mecanismo central de mesclagem por nome normalizado — nunca duplica, nunca sobrescreve customização, e (achado corrigido durante os próprios testes desta sprint) **respeita remoção deliberada do usuário**, via um registro interno (`config._seedAplicado`) de itens já introduzidos alguma vez, sem o qual uma remoção seria desfeita no carregamento seguinte.
- **Achado técnico que motivou o desenho**: `_load()` fazia um merge de config de nível superior (`Object.assign`) — se `catalogoSolucoes` já existisse no banco salvo (mesmo com poucos itens), simplesmente adicionar itens à lista hardcoded no código nunca chegaria a quem já tivesse usado o sistema antes. Confirmado testando o cenário real antes de decidir que um Service próprio era necessário.
- **Mecanismo desenhado para extensão futura**: preparado para receber usuários e configurações padrão como novas categorias de Seed Data, sem exigir mudança na chamada feita pelo `DataService` — só migrar os dados e escrever uma função de mesclagem nova, seguindo o padrão já documentado no próprio arquivo.
- Nenhuma tela, Service de domínio existente ou regra de negócio foi alterada — só a inicialização do `DataService`.
- Ver `CHANGELOG.md`, `RELEASE_NOTES_v0.9.1.md` e `RELATORIO_FINAL_SPRINT_v0.9.1.md` para o detalhamento completo.

### ✅ v0.9.2 — Sincronização de Dados Mestres: reescrita arquitetural da importação (concluída e validada)
- **Motivação real, não hipotética**: ao reimportar a planilha oficial na v0.9.1, o usuário reportou campos vazios (Modelo, Alunos, Serviços, Plugins, Add-ons). Diagnóstico baseado na implementação real (não na documentação) identificou 5 causas raiz, a mais impactante sendo que Serviços/Soluções só eram reconhecidos numa única coluna concatenada — nunca no formato de checklist (uma coluna por item), comum em planilhas reais de gestão de carteira.
- **Decisão de arquitetura**: em vez de continuar expandindo uma lista de aliases (abordagem que resolveria o sintoma de hoje, mas repetiria o mesmo problema a cada planilha nova), a importação foi redesenhada em 3 camadas — Reconhecimento (`ColumnMatcher`, novo módulo) → Extração → Gravação — desacopladas e testáveis isoladamente.
- **`ColumnMatcher`**: 4 estratégias em cadeia (exata, singular/plural, substring, fuzzy — reaproveitando `MatchingService.similaridade` com limiar mais estrito). Um bug real foi encontrado e corrigido durante os próprios testes desta correção: a estratégia de substring, sem critério de proporção, permitia que "Modelo" fosse engolido por "Modelo de Atendimento" — corrigido exigindo que a coluna cubra pelo menos 40% do nome canônico nessa direção.
- **Detector de 3 modos para Serviços/Plugins/Add-ons**: reconhece simultaneamente coluna única concatenada, coluna por categoria, e coluna por item (checklist) — testados isolados e combinados na mesma planilha, sem duplicar.
- **Diagnóstico detalhado no resumo da importação**: quais campos foram sincronizados (e em quantas linhas), quais valores foram ignorados (com o motivo), quais campos não foram encontrados — mais uma pré-visualização do mapeamento antes de confirmar a importação.
- **Preservação de dados operacionais testada explicitamente**: visita, SAC, plano, sinal de risco, anotação e documento populados antes de reimportar — confirmado que nenhum foi tocado, enquanto os dados mestres foram corretamente sincronizados.
- **Bug histórico crítico de duplicação de clientes revalidado** com a planilha exata do caso original — 67 → 67, sem duplicação.
- Ver `CHANGELOG.md`, `RELEASE_NOTES_v0.9.2.md`, `DIAGNOSTICO_SINCRONIZACAO_IMPORTACAO.md`, `PLANO_SINCRONIZACAO_DADOS_MESTRES.md` e `RELATORIO_FINAL_SPRINT_v0.9.2.md` para o detalhamento completo.

### 🔲 v0.9.3 — Cliente 360° (EM PAUSA — retomada após a v0.9.7)
A sprint de evolução da Página do Cliente para um Cliente 360° (arquitetura já aprovada — ver `PLANO_SPRINT_v0.9.3_Cliente360.md`) foi interrompida antes da implementação para resolver a questão estrutural de sincronização de dados mestres (v0.9.2), que o usuário identificou como base necessária para todas as próximas versões. A pausa se estendeu por mais quatro intercalações (v0.9.4, v0.9.5, v0.9.6 e v0.9.7, identidade visual em quatro etapas). Nenhuma linha de código desta sprint foi escrita ainda — o plano aprovado permanece válido e pronto para retomada. Numerada como v0.9.3 (não v0.10.0) para não colidir com a v0.10.0 já fixada (Sinais de Risco) em sprint muito anterior — é uma continuação da série de evoluções da Central de Informações do Cliente iniciada na v0.9.0.

### ✅ v0.9.4 — Identidade Visual alinhada ao Ecossistema Lyceum (concluída e validada)
- Pesquisa baseada em duas fontes primárias reais (não suposição estética): o post oficial do blog do Lyceum sobre o próprio rebranding da marca, e os valores de cor extraídos do site institucional via Brandfetch — documentada em `PROPOSTA_IDENTIDADE_VISUAL_LYCEUM.md`, aprovada antes de qualquer implementação.
- `--primary` passa do azul genérico de SaaS (`#155EEF`) para o azul institucional real do Lyceum (`#052C65`, "Deep Sapphire") — nos dois temas (claro e escuro), recalculado a partir da mesma lógica de contraste já existente.
- Nova variável `--marca-destaque` (`#FFCD39`, "Sunglow") — deliberadamente separada de `--amarelo` (cor de status já existente, sem nenhuma alteração), para as duas cores amarelas nunca se confundirem visualmente.
- **Divergência documentada da proposta original**: o carregamento de `'Inter'` via Google Fonts foi descartado após confirmar, durante a implementação, que `fonts.googleapis.com` não está na lista de domínios permitidos deste ambiente — mantendo o princípio já estabelecido de não depender de CDN externo em runtime. `'Inter'` permanece só como preferência de fonte de sistema.
- Nenhuma cor de status, layout, estrutura de tela ou regra de negócio foi alterada — confirmado por teste explícito.
- Ver `CHANGELOG.md` e `PROPOSTA_IDENTIDADE_VISUAL_LYCEUM.md` para o detalhamento completo.

### ✅ v0.9.5 — Identidade Visual Lyceum, Etapa 2: aplicação real + responsividade (concluída e validada)
- **Motivação real**: a v0.9.4 alterou as variáveis centrais do design system, mas o usuário reportou que a mudança pareceu restrita a "algumas cores". Uma auditoria real (CSS lido, 5 breakpoints testados visualmente) confirmou: o ícone da sidebar e 6 gráficos Chart.js usavam cor hardcoded, nunca migrada — não liam `var(--primary)`.
- **Logo oficial do Lyceum** incorporado como asset local (`assets/branding/lyceum-logo.webp`, fornecido pelo usuário) — composição Lyceum (com cartão de contraste, sem recolorir o asset) + Farol + subtítulo na sidebar, substituindo o antigo ícone genérico.
- **`Utils.cssVar()` (novo utilitário)**: resolve o problema estrutural de Chart.js não ler variáveis CSS — usado para eliminar os 7 pontos de cor hardcoded encontrados (confirmado por busca automatizada: zero ocorrências restantes).
- **Profundidade real**: `.card`/`.info-card` passam a usar `var(--shadow-sm)` (variável que existia desde a fundação do projeto, mas nunca era usada) — mudança central de 2 linhas com efeito perceptível em toda a aplicação.
- **Acento de marca no item de navegação ativo**: barra fina do amarelo Lyceum (`--marca-destaque`), sem preencher fundo — preservando a separação de cor de marca/status.
- **3 correções de responsividade**, cada uma confirmada por teste visual antes/depois: cabeçalho de "Meu Dia"/Carteira (título e botões competindo por espaço), cabeçalho da Página do Cliente (botão sobrepondo o nome — o mais severo dos três), cabeçalho da Central de Informações (título quebrando em 3 linhas).
- **Ajuste de escopo aprovado pelo usuário**: ícones não foram revisados por motivo estético nesta etapa — só seriam alterados por problema técnico, e nenhum foi encontrado. Padronização de iconografia fica para uma etapa futura de Design System.
- Validado nos 5 breakpoints pedidos (375/390/768/1024/1440) com medição automatizada de scroll horizontal — zero ocorrências indesejadas.
- Ver `CHANGELOG.md` e `DIAGNOSTICO_PLANO_IDENTIDADE_VISUAL_ETAPA2.md` para o detalhamento completo.

### ✅ v0.9.6 — Refinamento Visual, Etapa 3: hierarquia, contraste e peso visual (concluída e validada)
- **Motivação real**: após a v0.9.5, o usuário avaliou a implementação como "tecnicamente correta, mas visualmente não atingiu o objetivo" — pedindo análise da interface como produto SaaS a ser apresentado, não como código funcional. Auditoria visual real (captura em alta resolução) confirmou 7 problemas de composição, nenhum de cor errada — todos de contraste/hierarquia/peso.
- **KPIs "hero"**: variante discreta (borda superior + número maior) aplicada aos 4 KPIs do Dashboard Executivo e aos 4 primeiros do Dashboard — decisão baseada em evidência real da estrutura já existente (o primeiro grid do Dashboard Executivo já era estruturalmente o único indicador de "apresentação à liderança"), não em critério novo de negócio.
- **Topbar** com sombra sutil, **info-card** com contraste reforçado (fundo branco em vez de cinza sobre cinza), **tabela** com cabeçalho de maior contraste e zebra, **lockup de marca** (logo + Farol) redesenhado com espaçamento intencional.
- **Divergência real documentada**: o plano previa alterar a cor da borda dos cards de feed por severidade — investigação confirmou que essa hierarquia já existia no código (`severity-alta`/`media`/`positiva`); nenhuma alteração foi feita, para evitar retrabalho.
- Nenhuma cor de status ou de marca alterada; nenhum exagero visual introduzido (sem gradiente decorativo, glassmorphism, animação nova ou sombra forte), conforme diretriz explícita do usuário.
- Revalidados os 5 breakpoints de responsividade já corrigidos na v0.9.5 — zero regressão.
- Ver `CHANGELOG.md` e `DIAGNOSTICO_PLANO_REFINAMENTO_VISUAL_ETAPA3.md` para o detalhamento completo.

### ✅ v0.9.7 — Refinamento Visual 2.0: Composição Estrutural (concluída e validada)
- **Motivação real**: após a v0.9.6, o usuário avaliou que o resultado ainda parecia "o mesmo dashboard, com melhorias de CSS e a logo do Lyceum" — mesmo com todas as variáveis corretas e testes passando. Uma auditoria estrutural (não de detalhe isolado) identificou a causa: a cor de marca vivia confinada a ~15% da tela (a sidebar); o restante era neutro, a mesma composição de qualquer admin template genérico.
- **P0 implementado** (mudanças que alteram a percepção visual): topbar com fundo de marca (antes branca); títulos de página (`.page-header h1`) com cor de marca; KPI hero com fundo sólido (antes borda de 2px imperceptível); cabeçalho da Página do Cliente redesenhado como "Customer Profile Header" (faixa de identidade + zona de métricas); lockup logo Lyceum + Farol redesenhado como composição horizontal única, com separador explícito.
- **P1 implementado** (agrupamento e consistência): títulos de seção reais entre grupos de KPI (3 seções no Dashboard, 3 no Dashboard Executivo — 2 delas nunca tinham tido título nenhum); `.card-title` com cor de marca, propagando para títulos de card/gráfico em toda a aplicação; cabeçalho de tabela com identidade; card de resumo do dia ("Hoje você possui") com destaque de marca.
- **P2 avaliado e deliberadamente não implementado**: após validação visual das 6 telas pedidas com P0+P1 no lugar, a conclusão foi que a evolução já é perceptível imediatamente — implementar P2 (fundo geral, espaçamento fino) seria alterar por completude de lista, não por necessidade visual real. Não é uma pendência técnica desta sprint, é uma decisão de produto já tomada e aprovada.
- **Validação de percepção explícita**: comparação direta entre o "antes" documentado no diagnóstico e o "depois" renderizado, nas 6 telas pedidas, avaliada em 10 critérios (identidade, hierarquia, composição, equilíbrio de cor, destaque de KPI, hierarquia de títulos, percepção de marca, densidade, profissionalismo, consistência) — todos atendidos.
- **2 erros reais encontrados e corrigidos durante a própria implementação**: um bloco de HTML residual introduzido por engano ao reestruturar o cabeçalho do cliente; a cor do avatar (que representa o Health Score, dado de negócio real) perdida acidentalmente na mesma reestruturação — ambos corrigidos antes de seguir.
- Revalidados os 5 breakpoints de responsividade, incluindo teste visual específico dos elementos novos (Customer Profile Header, seções de KPI) nunca testados em mobile antes desta etapa.
- Ver `CHANGELOG.md` e `DIAGNOSTICO_REFINAMENTO_VISUAL_2.0.md` para o detalhamento completo.

### ✅ v0.10.0 — Sinais de Risco: módulo completo de gestão de risco percebido pelo CS (concluída e validada)
- `RiscoService`, `DashboardRiscoService` e `InsightRiscoService` criados — os 3 Services pedidos explicitamente na arquitetura da sprint. Nova sub-coleção `sinaisRisco` no cliente, seguindo o padrão já estabelecido (mesma migração, mesmo uso do `DataService`).
- Ciclo de vida completo: Identificado → Em acompanhamento → Resolvido/Encerrado sem ação, com auditoria automática de toda transição no histórico do cliente.
- Nova tela `riscos.js`, nova rota `riscos`, badge de sinais críticos na sidebar.
- **9 integrações realizadas**: Página do Cliente (aba + destaque no cabeçalho), Visão da Carteira (coluna + emoji por gravidade), Timeline (4 tipos de evento), Feed Inteligente/Meu Dia (novo detector de prioridade máxima), Dashboard (seção com KPIs e gráficos), Dashboard Executivo (KPIs + ranking + gráfico), Insights (mesclado ao motor existente), Pesquisa Global (emoji nos resultados), Agenda (aba de revisões vencidas).
- **Sem integração com Oportunidades CS** — módulo inexistente à época, dependência registrada em v0.15.0. O insight #6 pedido (risco + oportunidade simultânea) não foi implementado por esse motivo.
- Ver `CHANGELOG.md`, `RELEASE_NOTES_v0.10.0.md` e `RELATORIO_FINAL_SPRINT_v0.10.0.md` para o detalhamento completo de arquivos, testes e limitações.

### ✅ v0.10.1 — Auditoria Completa / Regressão Sistêmica (concluída e validada)
- Sprint de validação, sem funcionalidades novas: auditoria de tudo entregue até a v0.10.0, com evidência real de teste (nunca apenas leitura de código).
- Checklist de 108 itens (`CHECKLIST_FUNCIONAL_v0.10.1.md`) extraído da estrutura real do código, cobrindo navegação, Meu Dia/Feed, dashboards, Visão da Carteira, Página do Cliente (10 abas), telas globais de sub-coleção, Timeline, Agenda, Farol, Health Score, Insights, Relatórios, Importação, Configurações e integridade arquitetural.
- **Resultado: 106/108 confirmados corretos diretamente; 3 investigados como falso negativo do próprio script de teste (sistema confirmado correto em todos os casos); 1 achado real corrigido** (nomes de arquivo de exportação da Carteira ainda com a marca antiga).
- Revalidados com sucesso os dois bugs mais críticos já corrigidos em sprints anteriores: duplicação de clientes na importação (67→67 com a planilha exata do bug original) e detector de "sem visita" no Feed Inteligente (clientes nunca visitados continuam gerando evento, não omitidos).
- Ver `CHANGELOG.md`, `MATRIZ_RASTREABILIDADE_v0.10.1.md` e `RELATORIO_FINAL_SPRINT_v0.10.1.md` para o detalhamento completo.

### 🔜 v0.11.0 — Relacionamento (Contatos, Cadência, Reuniões) (planejada)
- Modelar a entidade **Contato** (pessoa do lado do cliente): pontos focais, cargos, canais de comunicação — como nova sub-coleção do cliente, seguindo o padrão já estabelecido.
- Modelar **Cadência**: hoje `cadenciaVisita`/`frequenciaContato` já existem como strings livres no cadastro; avaliar se viram um conceito estruturado de "próximo contato esperado" vinculado a um Contato específico.
- Modelar **Reunião**: decisão pendente desde a v0.8.0 — se é uma entidade própria (com participantes e pauta, vinculada a Contatos) ou uma variação de Visita com campo `tipo = 'Reunião'`. Recomenda-se decidir isso antes de escrever código, para não duplicar conceitos.
- Esta versão depende logicamente da v0.7.0 ter estabelecido o padrão de referência de pessoas (`UsuarioService`) e origem (`OrigemRef`), mas não tem dependência técnica bloqueante.

### 🔜 v0.12.0 — Preparação para Reuniões (planejada)
- Depende de v0.11.0 (Contatos e Reuniões) estar implementada — "preparar uma reunião" pressupõe saber quem vai participar.
- Tela ou modal que consolide, antes de uma reunião: histórico recente do cliente (Timeline), sinais de risco ativos, oportunidades em andamento, plano de ação vigente — tudo já modelado nas versões anteriores, esta versão é majoritariamente de agregação e apresentação.

### 🔜 v0.13.0 — DataSync (planejada, explicitamente fora de escopo até nova instrução)
`MatchingService` e `AliasService` foram desenhados deliberadamente para serem reutilizados por este módulo — mas ele **não foi implementado** e não deve ser iniciado sem instrução explícita. O que já existe e o DataSync poderá reaproveitar sem alteração:
- `MatchingService.encontrarCliente(nome, clientes, aliases)` — função pura, não depende de como os dados chegam até ela.
- `AliasService` — persistência de vínculos manuais, já desacoplada do fluxo de importação por planilha especificamente.
O que o DataSync precisaria adicionar (não existe hoje): lógica de múltiplas fontes simultâneas, resolução de conflito quando a mesma entidade vem de fontes diferentes com dados divergentes (não é o mesmo problema que "qual cliente é este" — é "qual valor confiar quando duas fontes discordam"), possivelmente agendamento/sincronização automática, e um matching equivalente para Usuários/Contatos/Oportunidades (hoje o matching fuzzy só existe para Cliente).

### 🔜 v0.14.0 — Produtividade e UX (planejada)
Agrupa as melhorias de arquitetura e experiência já identificadas ao longo do projeto, mas nunca priorizadas por não bloquear nenhuma sprint de funcionalidade:
- **Fatia de Services derivados**: `HealthScoreService`, `InsightsService`, `DashboardService`, `AgendaService`, `TimelineService`, `RelatorioService`, `ImportacaoService` — cada um recebendo a lógica de agregação hoje espalhada nos respectivos módulos de tela, para que as telas passem a ser puramente apresentação.
- **Preparação explícita para API REST**: tornar as funções do `DataService` de fato assíncronas (`async`/`Promise`), ainda operando sobre `localStorage` internamente, para validar que nenhuma tela quebra ao lidar com Promises antes de existir uma API real. Introduzir um mecanismo de configuração (`DataService.setBackend('local' | 'rest')`).
- **Login, perfis e permissões**: depende da preparação de API REST estar concluída. A entidade `Usuario` já existe desde a v0.7.0, mas `config.usuarioAtual` ainda é uma string separada, sem vínculo com essa coleção e sem autenticação real.
- **Modularização de `dashboard.js`**: o arquivo já ultrapassa 36KB (antes mesmo dos KPIs comerciais da v0.8.0) e cresce a cada sprint que adiciona uma seção nova. Extrair seções por módulo próprio (`dashboard-riscos-ui.js`, `dashboard-comercial-ui.js`) mantendo `dashboard.js` como orquestrador.
- **Extração do padrão de detectores para a Timeline**: `FeedService` já usa uma lista de funções detectoras extensível; `timeline.js` ainda usa blocos `.forEach()` hardcoded por sub-coleção. Unificar os dois padrões antes que mais entidades (Contatos, Reuniões, Oportunidades) precisem do mesmo tratamento manual repetidas vezes.
- Demais melhorias de UX/performance já registradas na seção abaixo, priorizadas conforme uso real.

### 🔜 v0.15.0 — Oportunidades CS (planejada, renumerada — antes reservada como v0.9.0)
Módulo completo para registrar, acompanhar e mensurar oportunidades comerciais identificadas pelo CS — não substitui o CRM do Gerente de Contas, apenas demonstra o valor gerado pelo Customer Success.
- Criar `OportunidadeService` e `DashboardOportunidadeService` (pedidos explicitamente), e o modelo de dados de Oportunidade como nova sub-coleção do cliente, seguindo o padrão de Visita/SAC/Plano já estabelecido.
- **A base já está preparada** por três entregas anteriores, não apenas duas: `OrigemRef` (v0.7.0) fornece o padrão de vínculo de origem que uma Oportunidade precisa (nasce a partir de Visita, SAC, Reunião, etc.); os campos comerciais da v0.8.0 (`servicosContratados`, `solucoesContratadas`, `modelo`, `contrato`, `licenciamento`) fornecem os dados de que a inteligência de identificação de oportunidades precisa; e a v0.9.0 aprofundou esses mesmos campos (Cidade/UF, Próxima Renovação, reconhecimento via importação), tornando a base de dados sobre a qual a inteligência de oportunidades vai operar mais completa e confiável.
- Adicionar um detector `detectarOportunidades(clientes, desde)` ao `FeedService` — a arquitetura já foi desenhada para isso: basta escrever a função e adicioná-la à lista `DETECTORES`, sem tocar em mais nada.
- Adicionar a regra correspondente em `InsightRiscoService.gerarInsightsCliente` (cruzando `RiscoService.listarAtivosPorCliente` com as oportunidades ativas do mesmo cliente) — o comentário já existe no código apontando exatamente onde.
- Implementar a inteligência de identificação de oportunidades já estruturalmente prevista na v0.8.0 (cliente com Banco de Horas sem Sustentação, cliente On Premise, cliente sem determinado Plugin/Add-on, cliente em renovação, cliente com muitos alunos e poucos módulos).
- Avaliar se "follow-up" (mencionado no pedido original de "Meu Dia") é uma entidade própria ou uma variação de Anotação/Plano com um campo de data de retorno — decisão de modelagem ainda não tomada.
- Decidir se `responsavelCS`/`gerenteContas` devem migrar de string para referência obrigatória a `Usuario` antes desta sprint, já que o pedido de "qual CS gera mais oportunidades" depende de agrupamento confiável por pessoa (`UsuarioService` já existe desde a v0.7.0, mas o vínculo `responsavelCSId` ainda é opcional/best-effort) — esta decisão continua pendente, não foi resolvida pela v0.9.0.
- Posicionada depois de v0.11.0-v0.14.0 porque depende dessas decisões de modelagem ainda não tomadas (referência obrigatória a Usuario; Reunião como entidade própria) — as demais versões planejadas não têm essa mesma dependência bloqueante.

## Melhorias identificadas mas fora do escopo (registradas, não implementadas)

- **Services de domínio ainda leem `Storage.getConfig()` em vez de `ConfiguracoesService.obterConfig()`.** `ClienteService`, `VisitaService`, `SacService`, `PlanoService`, `AnotacaoService` e `DocumentoService` têm cada um sua própria função local `usuarioAtual()` que lê `Storage.getConfig().usuarioAtual` — uma dependência em direção a `Storage` (a fachada), quando o ideal seria irem direto ao `ConfiguracoesService` (o Service de domínio correto para esse dado) ou a um utilitário compartilhado. Baixo risco hoje (é só leitura, 3 linhas repetidas por arquivo), mas vale uma limpeza pontual quando algum desses arquivos for tocado por outro motivo.
- **Calibração dos limiares de similaridade do `MatchingService` (0.55 mínimo / 0.84 automático) foi feita com os casos reais conhecidos e cenários sintéticos, não com um conjunto de validação estatístico maior.** Conforme mais importações reais acontecerem, vale revisitar esses números.
- **Nenhuma tela além do Importador consome `MatchingService`/`AliasService` hoje.** Uma melhoria futura razoável seria oferecer matching assistido também ao criar um cliente manualmente pela Visão da Carteira, mas isso não foi pedido.
- **Base de demonstração com poucas interações registradas.** Como a base foi resetada diversas vezes durante o desenvolvimento e correção de bugs, hoje ela não tem visitas, SACs ou planos de ação reais — isso faz com que vários indicadores apareçam com os mesmos valores-base em quase todos os clientes. Recomendação: popular alguns registros de exemplo antes de demonstrações futuras.
- **Dashboard Executivo mistura dois conceitos de risco em cards adjacentes sem diferenciação visual clara**: "Clientes Críticos" (baseado em Farol) aparece ao lado de métricas de Health Score. Não corrigido por ser uma decisão de design que merece validação com quem apresenta o dashboard à liderança.
- **`RiscoService` não guarda timestamp dedicado de "resolvidoEm"** — o tempo médio de resolução usa `criadoEm` como aproximação. Se vier a ser usado em relatórios formais para a liderança, vale adicionar esse timestamp explícito.
- **Nenhuma tela permite filtrar a Visão da Carteira por "possui sinal de risco ativo"** — o indicador visual (emoji) e a coluna dedicada existem, mas não um filtro rápido equivalente aos de Farol/Segmento/Risco de Churn.
- **`UsuarioService.encontrarPorNome` usa igualdade exata, não busca fuzzy** — diferente do `MatchingService` usado para clientes. Aceitável hoje porque a coleção de usuários é pequena e cadastrada manualmente; se usuários vierem a ser importados/sincronizados de fonte externa, vale um `MatchingService` equivalente para pessoas.
- **`sinalRisco.planoAcaoId` e `sinalRisco.origem` coexistem, sem depreciação formal do primeiro.** Quando a tela `riscos.js` for revisitada por outro motivo, vale avaliar se `origem` pode se tornar a única fonte.
- **`config.usuarioAtual` ainda não está vinculado à entidade `Usuario`** — a coleção existe (`UsuarioService`) mas a sessão atual continua sendo identificada por uma string separada. Intencional até a v0.14.0 (Login, perfis e permissões).
- **`cadastro.responsavelCS`/`gerenteContas` continuam sendo strings livres, com `responsavelCSId` apenas best-effort** — vincula automaticamente quando o nome bate exatamente com um usuário cadastrado, mas não é obrigatório nem validado. Isso é um risco real para a v0.15.0 (Oportunidades CS), que precisa agrupar "qual CS gera mais oportunidades" de forma confiável — ver recomendação na entrada da v0.15.0.
- **Nenhum Service dedicado para os indicadores comerciais do Dashboard Executivo (v0.8.0)** — são contagens simples calculadas inline sobre `cadastro.modelo`/`licenciamento`/`contrato`/`servicosContratados`, no mesmo padrão de outros KPIs desse dashboard que também não têm Service próprio.
- **`SolucaoService.remover()` não remove o vínculo de clientes que já possuem a solução** — preserva o histórico de "o cliente teve isso contratado" em vez de apagar silenciosamente.
- **`SEED_USUARIOS` e `DEFAULT_CONFIG` (pesos de Health Score, domínios) ainda não foram migrados para o mecanismo de `SeedDataService` (v0.9.1)** — o escopo daquela sprint foi restrito ao Catálogo de Soluções, por pedido explícito. O mecanismo já está desenhado para receber essas categorias sem exigir mudança na chamada feita pelo `DataService`, mas a migração em si ainda não foi feita.
- **`config._seedAplicado` (v0.9.1) cresce a cada nova categoria de seed futura** — impacto de tamanho esperado como mínimo (só nomes normalizados), mas vale reavaliar se o número de categorias de seed crescer significativamente.

## Nota sobre compatibilidade com API REST futura

A partir da Fatia 3, a aplicação está estruturalmente preparada para essa troca em **todo o modelo de dados hoje coberto por Services** (Cliente e suas sete sub-coleções — incluindo Sinais de Risco desde a v0.10.0 —, Configurações, Meta, Filtros Favoritos, Usuários, Catálogo de Soluções): todas as telas dependem de `Storage`, que depende dos Services de domínio, que dependem exclusivamente do `DataService`. Se o `DataService` for reescrito por dentro para chamar uma API REST (mantendo a mesma assinatura de funções, agora retornando Promises), **apenas o `DataService` precisa ser alterado** — nem os Services, nem `Storage`, nem nenhuma tela.

A ressalva importante permanece a mesma desde a Fatia 1: como as funções do `DataService` hoje são **síncronas** (retornam o valor direto, não uma Promise), qualquer tela que fizer `const clientes = Storage.getClientes()` sem `await` vai quebrar quando `getClientes()` passar a retornar uma Promise de verdade. Isso é esperado e está mapeado como parte da v0.14.0 — não é um problema das versões atuais, mas é a próxima barreira real antes de uma API REST poder substituir o `localStorage` sem tocar nas telas.

O que **ainda não** está coberto por essa preparação: a lógica dentro de `health.js`, `insights.js`, `dashboard.js`, `agenda.js`, `timeline.js`, `farol.js`, `relatorios.js` e `importador.js` continua acessando `Storage.getClientes()` e demais funções diretamente, sem passar por um Service próprio — é o que a v0.14.0 pretende resolver.
