# Changelog — Farol (Central de Gestão Customer Success)

Todas as alterações relevantes do projeto são registradas aqui, em ordem cronológica inversa (mais recente primeiro).

**Nota sobre renumeração (ver `ROADMAP.md`):** a numeração de versões foi oficialmente revisada para refletir a estratégia real do produto. Sinais de Risco (antiga v0.8.0) passou a ser **v0.10.0**; a auditoria completa que a sucedeu (antiga v0.9.0) passou a ser **v0.10.1**; "Meu Dia"/Feed Inteligente (não versionada) passou a ser **v0.6.0**; a preparação estrutural de Entidade Usuário/OrigemRef (não versionada) passou a ser **v0.7.0**; Oportunidades CS (reservada como v0.9.0) passou a ser **v0.15.0**; a sprint de Cliente 360° (chamada "v0.10" no pedido original que a propôs) passou a ser **v0.9.3**, para não colidir com a v0.10.0 já fixada (Sinais de Risco). Todo o conteúdo técnico das entradas abaixo é idêntico ao originalmente documentado — apenas os números e a ordem foram corrigidos.

---

## [v0.9.7] — Refinamento Visual 2.0: Composição Estrutural (Identidade Lyceum aplicada ao produto)

**Tipo:** Redesenho de composição visual — as etapas anteriores (v0.9.4/v0.9.5/v0.9.6) corrigiram cor, aplicação real e hierarquia pontual de detalhe; esta etapa corrige a **composição estrutural**: onde a cor de marca vive na tela, não apenas se a variável está correta.

### Contexto
Após a v0.9.6, o usuário avaliou que o resultado ainda parecia "o mesmo dashboard, com algumas melhorias de CSS e a logo do Lyceum" — mesmo com todas as variáveis de cor corretas e testes automatizados passando. Uma nova auditoria visual, desta vez estrutural (não de detalhe isolado), identificou a causa raiz: a cor de marca (`--primary`) estava confinada a ~15% da área visual de cada tela (a sidebar), enquanto ~85% (topbar, cards, tabelas, títulos) permanecia neutro — a mesma composição de qualquer admin template genérico (sidebar escura + conteúdo branco), independente de a paleta de cores estar correta. Ver `DIAGNOSTICO_REFINAMENTO_VISUAL_2.0.md`, aprovado com um plano priorizado em P0 (mudanças estruturais) e P1 (agrupamento e consistência) antes desta implementação.

### Adicionado — P0 (mudanças que alteram a percepção visual)
- **Topbar redesenhada com fundo de marca** (`background: var(--primary)`, antes branca): busca, ícones e avatar do usuário reajustados para contraste sobre o novo fundo (variantes específicas, sem alterar os estilos genéricos usados em outros contextos). O avatar do usuário logado (`#topbar-avatar`) passa a usar `--marca-destaque` como fundo — primeiro uso real do amarelo institucional como elemento de destaque, não apenas decorativo residual.
- **`.page-header h1` com cor de marca** (`var(--primary)`, antes `--text` padrão): título de cada página do sistema ganha uma assinatura visual repetida em toda a aplicação.
- **`.kpi-card.hero` redesenhada com fundo sólido** (antes: borda superior de 2px, imperceptível a distância normal de leitura): os KPIs identificados em sprint anterior como indicadores principais (4 no Dashboard, 4 no Dashboard Executivo) agora têm destaque real, com ícone em `--marca-destaque`.
- **Cabeçalho da Página do Cliente redesenhado como "Customer Profile Header"**: nova estrutura em 2 zonas dentro do mesmo card — uma faixa de identidade com fundo de marca (avatar com anel de contraste, nome, badges, ações) e uma zona neutra de métricas (valor mensal/anual, health score, última visita) abaixo. Novas classes `.cliente-header-card`/`.cliente-header-identidade`/`.cliente-header-metricas`/`.badge-outline-inverse`/`.btn-secondary-inverse` (substituindo `.cliente-header` da v0.9.5).
- **Lockup de marca redesenhado como composição única**: logo Lyceum e "Farol"/subtítulo, antes empilhados verticalmente com apenas espaçamento entre si, agora dispostos horizontalmente com um separador vertical explícito (`.brand-divider`) — comunicando "Lyceum (ecossistema) | Farol (produto)" como uma unidade de design, não dois elementos posicionados um perto do outro.

### Adicionado — P1 (agrupamento e consistência)
- **`.kpi-section-title` (nova classe)**: títulos de seção entre grupos de KPI, com barra lateral de `--marca-destaque` — substitui títulos "soltos" (só existia para 1 de 3 grupos no Dashboard, nenhum tinha tratamento visual). Aplicado às 3 seções do Dashboard ("Visão Geral da Carteira", "Alertas Operacionais", "Sinais de Risco") e às 3 do Dashboard Executivo ("Indicadores para a Liderança", "Sinais de Risco", "Informações Comerciais").
- **`.card-title` com cor de marca** (`var(--primary)`, antes `--text` padrão): propaga automaticamente para títulos de card e de gráfico em toda a aplicação (ex: "Distribuição do Farol", "Central de Informações"), sem exigir alteração individual em cada tela.
- **Cabeçalho de tabela (`table.data-table th`) com identidade**: fundo `--primary-bg` e texto `--primary` (antes `--bg-subtle`/`--text`) — rompe a semelhança com planilha genérica.
- **Card de resumo do dia ("Hoje você possui", tela Meu Dia) com destaque de marca** (`.card-resumo-dia-hero`, fundo `--primary`): diferencia o resumo executivo do dia dos cards de feed operacional neutros abaixo.

### Corrigido durante a própria implementação (achados reais, não previstos no plano)
- Ao reestruturar o cabeçalho do cliente, dois erros foram introduzidos e corrigidos antes de seguir: (1) um bloco de HTML residual sem função, criado por engano durante a edição, removido imediatamente; (2) a cor do avatar do cliente (que representa visualmente o Health Score — um dado de negócio real) foi perdida ao remover o atributo de estilo inline durante a reestruturação, e precisou ser restaurada explicitamente.

### Não implementado (P2, decisão deliberada)
- O plano previa um P2 opcional (fundo geral da aplicação com referência sutil de marca; revisão fina de espaçamento). Após validação visual das 6 telas pedidas com os P0+P1 implementados, a conclusão foi que a evolução visual já é perceptível imediatamente e o produto já comunica identidade própria — implementar P2 nesse ponto seria alterar por completude de lista, não por necessidade visual real, o que o usuário advertiu explicitamente para evitar. P2 permanece documentado no diagnóstico como opção futura, não descartado, apenas não priorizado.

### Não alterado
- **Nenhuma cor de status foi tocada** — `--verde`, `--amarelo`, `--vermelho`, `--critico` permanecem exatamente com os valores das etapas anteriores, confirmado por teste explícito.
- Nenhum modelo de dados, Service, regra de negócio, navegação ou funcionalidade foi alterado.
- A responsividade corrigida na v0.9.5 foi preservada e revalidada nos mesmos 5 breakpoints (375/390/768/1024/1440) — incluindo os elementos estruturalmente novos desta etapa (Customer Profile Header, seções de KPI, topbar de marca), nunca testados em mobile antes desta validação.

### Validado
- **Validação visual explícita de percepção**: comparação direta entre o estado documentado no diagnóstico ("antes") e o estado renderizado após P0+P1 ("depois"), nas 6 telas pedidas (Meu Dia, Minha Carteira, Dashboard, Dashboard Executivo, Página do Cliente, Central de Informações) — critério de aceite: a diferença é perceptível imediatamente por alguém que não conhece o código, não apenas confirmável por teste automatizado.
- Avaliação nos 10 critérios pedidos (presença de identidade, hierarquia, composição, equilíbrio de cor, destaque de KPI, hierarquia de títulos, percepção de marca, densidade de informação, aparência profissional, consistência entre telas) — todos atendidos, decisão registrada de não implementar P2.
- Revalidados os 5 breakpoints de responsividade, incluindo teste visual específico do Customer Profile Header em 375px (nunca testado com a nova estrutura de 2 zonas) e das seções de KPI em mobile.
- Bateria de regressão completa (17 rotas, 10 abas do perfil, cliente novo aceitando sinal de risco, matching de importação histórico, Catálogo de Soluções do Seed Data, menu mobile, modo escuro): **0 erros de console**.
- Confirmado por teste automatizado que as 4 cores de status permanecem exatas.

### Limitações conhecidas
- P2 (fundo geral com referência de marca; espaçamento fino) não foi implementado — decisão deliberada, não pendência técnica. Pode ser retomado no futuro se uma nova avaliação visual identificar necessidade real.
- Nenhuma nova auditoria visual ampla foi feita além das 6 telas pedidas nesta etapa.
- Todas as limitações registradas em sprints anteriores permanecem válidas.

---

## [v0.9.6] — Refinamento Visual, Etapa 3 (hierarquia, contraste e peso visual)

**Tipo:** Refinamento visual — as etapas anteriores (v0.9.4, v0.9.5) corrigiram cor e responsividade; esta etapa ataca hierarquia, contraste e peso visual, para que o Farol pareça um produto SaaS profissional pronto para apresentação, não apenas uma aplicação com as variáveis certas.

### Contexto
Após a v0.9.5, o usuário avaliou a implementação como "tecnicamente correta, mas visualmente não atingiu o objetivo" — pedindo que a interface fosse analisada como um produto a ser apresentado, não como código funcional. Uma auditoria visual real (captura em alta resolução, tela por tela, não apenas teste de variável) identificou 7 problemas de composição — nenhum de cor errada, todos de contraste/hierarquia/peso. Ver `DIAGNOSTICO_PLANO_REFINAMENTO_VISUAL_ETAPA3.md`, aprovado antes desta implementação, com 10 diretrizes adicionais do usuário (preservar tudo que já funciona; não exagerar; decidir KPIs "hero" com evidência, não suposição; validar responsividade nos 5 breakpoints já corrigidos).

### Adicionado
- **Variante "hero" discreta em `.kpi-card`** (`border-top: 2px solid var(--primary)` + número ligeiramente maior) — aplicada aos KPIs que a própria estrutura de dados já tratava como indicadores principais, sem inventar nenhuma regra de negócio nova:
  - Dashboard Executivo: os 4 KPIs do primeiro grid (`Receita Mensal da Carteira`, `Clientes Estratégicos`, `Receita em Risco`, `Clientes Críticos`) — decisão baseada em evidência direta: esse grid já era, desde sprints anteriores, o único da tela, e o subtítulo da própria página já diz "Visão para apresentação à liderança".
  - Dashboard: os 4 primeiros KPIs do primeiro grid (`Total de Clientes`, `Receita Mensal`, `Receita Anual`, `Ticket Médio`) — o "tamanho e valor da carteira", que respondem à pergunta mais imediata antes da segmentação de saúde (Estratégicos/Saudáveis/Em Risco/Críticos, que permanecem no padrão visual normal).
  - Parâmetro `hero` adicionado como argumento opcional (default `false`) à função `kpi()` já existente em `js/dashboard.js` — nenhuma chamada anterior precisou ser alterada por causa do novo parâmetro, só as 8 chamadas que receberam `hero: true`.

### Alterado
- **`.topbar`**: `box-shadow` sutil adicionada, complementando a borda inferior de 1px — a barra deixa de "desaparecer" visualmente sobre o corpo da página.
- **`.info-card`** (Central de Informações): fundo alterado de `var(--bg-subtle)` para `var(--bg-elevated)`, com borda mais definida (`var(--border-strong)`) — os cards passam a se destacar como sub-seções de leitura, não como campos de formulário. Sombra própria removida deliberadamente (já vive dentro de um `.card` com sombra própria; duas sombras aninhadas pareciam profundidade excessiva).
- **`table.data-table th`**: contraste reforçado (`color: var(--text)` em vez de `var(--text-muted)`, peso 700, borda inferior de 2px) — cabeçalho de tabela deixa de ser quase invisível.
- **`table.data-table tbody tr:nth-child(even)`** (novo): zebra sutil com `var(--bg-subtle)`, facilitando a leitura horizontal em listas longas (a Carteira tem 67 linhas). Hover da linha passa a usar `var(--primary-bg)` em vez de `var(--bg-subtle)` (que agora é a cor da zebra, para não colidir).
- **`.sidebar-brand`**: espaçamento e proporção redesenhados (gap de 8px→12px, padding ajustado, nova borda inferior sutil `rgba(255,255,255,0.06)`) — o logo Lyceum e o texto "Farol"/subtítulo passam a ler como uma composição de marca única e deliberada, não dois elementos empilhados sem relação visual pensada entre si.

### Investigado e descartado (divergência real entre o plano aprovado e a implementação, documentada com transparência)
O plano previa alterar a cor da borda esquerda dos cards de feed ("O que mudou", em Meu Dia) para refletir a severidade real do evento. Ao investigar o código antes de implementar, confirmou-se que essa hierarquia **já existia**: as classes `severity-alta`/`severity-media`/`severity-positiva` já mapeavam para vermelho/amarelo/verde respectivamente, consumidas dinamicamente a partir do campo `severidade` de cada evento do feed. O que a avaliação visual original (na sprint anterior) percebeu como "sempre amarelo" era um artefato da base de dados de teste — todos os eventos gerados tinham a mesma severidade real ("sem visita recente", que mapeia para "média"/amarelo) — não uma ausência de implementação. **Nenhuma alteração foi feita neste ponto**, para não retrabalhar algo que já funcionava corretamente.

### Não alterado
- **Nenhuma cor de status ou de marca foi tocada** — `--verde`, `--amarelo`, `--vermelho`, `--critico`, `--primary`, `--marca-destaque` permanecem exatamente com os valores das etapas anteriores, confirmado por teste explícito.
- Nenhum modelo de dados, Service, regra de negócio, navegação ou funcionalidade foi alterado.
- A responsividade corrigida na v0.9.5 foi preservada — revalidada nos mesmos 5 breakpoints (375/390/768/1024/1440), sem nenhuma ocorrência de scroll horizontal.
- Nenhuma biblioteca externa, gradiente decorativo, animação nova, glassmorphism ou sombra forte foi introduzida — cada ajuste foi deliberadamente sutil, conforme diretriz explícita do usuário de não exagerar.

### Validado
- Avaliação visual real (não apenas teste automatizado) das 6 telas pedidas: Meu Dia, Minha Carteira, Dashboard, Dashboard Executivo, Página do Cliente, Central de Informações — capturadas em alta resolução (2x) antes e depois de cada ajuste, comparando hierarquia, contraste, espaçamento e sensação de produto acabado.
- Bateria de regressão completa (17 rotas, 10 abas do perfil, cliente novo aceitando sinal de risco, matching de importação histórico, menu mobile, modo escuro): **0 erros de console**.
- Confirmado por teste automatizado que as 4 cores de status e as 2 cores de marca permanecem exatas.
- Confirmado que exatamente 4 KPIs recebem a variante `hero` em cada um dos dois dashboards, por contagem automatizada de elementos `.kpi-card.hero`.
- Revalidados os 5 breakpoints de responsividade (375/390/768/1024/1440) — zero ocorrências de scroll horizontal indesejado.

### Limitações conhecidas
- A hierarquia visual de KPIs "hero" foi aplicada apenas ao Dashboard e Dashboard Executivo — Minha Carteira não recebeu o mesmo tratamento porque, diferente das outras duas telas, sua estrutura de KPIs não tem um primeiro grupo estruturalmente diferenciado que justificasse a escolha sem inventar critério novo; manter os 6 KPIs dessa tela visualmente consistentes (sem hero) foi a decisão mais alinhada à diretriz de não inventar regra de negócio.
- Todas as limitações registradas em sprints anteriores permanecem válidas.

---

## [v0.9.5] — Identidade Visual Lyceum, Etapa 2 (aplicação real + responsividade)

**Tipo:** Correção e aprofundamento visual — a v0.9.4 alterou as variáveis centrais do design system, mas deixou pontos reais sem migrar; esta etapa corrige esses pontos e aplica a identidade de forma visualmente perceptível em toda a interface, além de corrigir 3 problemas de responsividade confirmados por teste visual real.

### Contexto
Após a v0.9.4, o usuário reportou que a mudança pareceu restrita à troca de variáveis CSS, sem reflexo perceptível na aplicação. Uma auditoria real (lendo o CSS e testando visualmente nos 5 breakpoints pedidos, não por suposição) confirmou a queixa: o elemento mais visível de toda a marca — o ícone da sidebar — nunca migrou da cor antiga, porque usava um valor hardcoded em vez de `var(--primary)`. O mesmo padrão se repetia em 6 gráficos Chart.js (que não leem variáveis CSS automaticamente). Ver `DIAGNOSTICO_PLANO_IDENTIDADE_VISUAL_ETAPA2.md` para o diagnóstico completo, aprovado antes desta implementação.

### Adicionado
- **`assets/branding/lyceum-logo.webp`** — logo oficial do Lyceum, fornecido pelo usuário, incorporado como asset local do projeto (180×82px, fundo transparente) — nunca carregado de URL externa, funcionando offline/GitHub Pages/zip extraído, exatamente como exigido.
- **Composição de marca na sidebar**: logo Lyceum (dentro de um pequeno cartão branco, para contraste sobre o fundo escuro da sidebar sem recolorir ou distorcer o asset original) acima do nome "Farol" e subtítulo — substituindo o antigo `.logo-mark` (ícone genérico com gradiente hardcoded).
- **`Utils.cssVar(nome)`** (novo utilitário) — lê o valor computado de qualquer variável CSS a partir de JS. Criado especificamente para resolver o problema de Chart.js não ler `var(--x)` diretamente; funciona automaticamente nos dois temas, sem exigir `if` de tema em cada gráfico.
- **Acento de marca no item de navegação ativo**: barra fina de `--marca-destaque` (amarelo Lyceum) via `box-shadow: inset`, sem preencher o fundo com amarelo — preservando a separação entre cor de marca e cor de status.
- **Sombra sutil em `.card` e `.info-card`** (`box-shadow: var(--shadow-sm)`) — variável que já existia desde a fundação do design system, mas nunca era usada; nenhum card do sistema tinha profundidade antes desta correção.
- **3 correções de responsividade**, confirmadas por teste visual real nos breakpoints 375/390/768/1024/1440:
  - `.page-header` (usado por "Meu Dia", Carteira, e outras telas): abaixo de 600px, título e botões de ação passam a empilhar verticalmente em vez de disputar a mesma linha.
  - Cabeçalho da Página do Cliente: nova estrutura (`.cliente-header`/`.cliente-header-info`/`.cliente-header-actions`, substituindo estilos inline sem `flex-wrap`) — abaixo de 600px, empilha em coluna, eliminando a sobreposição do botão "Editar cadastro" sobre o nome do cliente e a quebra de texto palavra-por-palavra que ocorriam antes.
  - Cabeçalho da Central de Informações (`.info-header`, nova classe): mesmo tratamento de `flex-wrap`, eliminando a quebra do título "Central de Informações" em 3 linhas e o corte do botão "Gerenciar soluções" na borda da tela.

### Corrigido (achados reais do diagnóstico, todos confirmados por teste)
- **7 ocorrências de cor hardcoded eliminadas**: `.sidebar-brand .logo-mark` (gradiente `#155EEF`→`#4C8DFF`) e 6 cores em gráficos Chart.js (`js/clientes.js`: radar e evolução de Health Score; `js/dashboard.js`: distribuição por Gerente/Responsável, Cloud x On Premise, distribuição de Soluções) — todas agora lidas de `Utils.cssVar('--primary')` ou compostas a partir do RGB do novo azul institucional.
- **Confirmado por busca automatizada**: zero ocorrências de `#155EEF`/`#4C8DFF` em todo o projeto (CSS e JS) após a correção.

### Não alterado
- **Nenhuma cor de status foi tocada** — confirmado por teste explícito que `--verde`, `--amarelo`, `--vermelho`, `--critico` permanecem com os mesmos valores hexadecimais de sempre.
- **Ícones não foram revisados nem substituídos por motivo estético** — por decisão explícita do usuário ao aprovar o plano, ajustando a seção 2.7 original: só seria alterado ícone se houvesse problema técnico de responsividade ou funcionamento; nenhum foi encontrado, então nenhum ícone foi tocado nesta etapa. Uma padronização de iconografia fica para uma etapa futura de Design System.
- Nenhum modelo de dados, Service, regra de negócio, navegação ou estrutura de tela foi alterado — confirmado por bateria de regressão completa.
- O logo oficial do Lyceum não foi redesenhado, recolorido ou distorcido — o asset é usado exatamente como fornecido; o problema de contraste sobre fundo escuro foi resolvido com um elemento de UI adicional (cartão branco), não com alteração do arquivo de imagem.

### Validado
- Testado visualmente nos 5 breakpoints pedidos (375, 390, 768, 1024, 1440) — confirmado por medição automatizada de `scrollWidth`/`clientWidth` que nenhum deles produz scroll horizontal indesejado.
- Os 3 pontos de quebra confirmados no diagnóstico (achados 1.1, item de "Meu Dia"; cabeçalho da Carteira; cabeçalho da Página do Cliente) testados individualmente antes e depois da correção, com evidência visual (screenshot).
- Bateria de regressão completa (17 rotas, 10 abas do perfil, cliente novo aceitando sinal de risco, matching de importação histórico, menu mobile, modo escuro): **0 erros de console**.
- Confirmado por teste automatizado que as 4 cores de status permanecem exatas, e que nenhuma ocorrência de cor antiga (`#155EEF`/`#4C8DFF`) resta no DOM renderizado.

### Limitações conhecidas
- A padronização de iconografia (revisão de consistência entre ícones de telas diferentes) foi deliberadamente adiada para uma etapa futura de Design System, por decisão explícita do usuário nesta sprint.
- Esta etapa corrigiu os 3 pontos de responsividade confirmados no diagnóstico prévio — uma auditoria futura mais ampla (todas as telas, todos os componentes) pode revelar pontos adicionais não cobertos aqui.

---

## [v0.9.4] — Identidade Visual alinhada ao Ecossistema Lyceum

**Tipo:** Ajuste de design system (paleta de cores e tipografia) — sem alteração de layout, estrutura de tela, ou qualquer regra de negócio

### Contexto
O Farol usava uma paleta de azul genérica de SaaS (`#155EEF`), sem nenhuma relação com a identidade real do Lyceum, o ecossistema para o qual o produto foi especificamente concebido. Antes de qualquer alteração, foi produzida uma pesquisa baseada em duas fontes primárias reais — não em suposição estética: o post oficial do blog do Lyceum sobre o próprio rebranding da marca (explicando que azul representa "confiança" e amarelo representa "intelecto"), e os valores de cor extraídos diretamente do site institucional `lyceum.com.br` via Brandfetch. Ver `PROPOSTA_IDENTIDADE_VISUAL_LYCEUM.md` para o detalhamento completo da pesquisa e da proposta aprovada antes desta implementação.

### Alterado
- **`--primary`**: de `#155EEF` (azul genérico) para `#052C65` ("Deep Sapphire", o azul real do Lyceum, extraído do site institucional). `--primary-dark` e `--primary-bg` recalculados a partir do mesmo tom.
- **`--sidebar-active-bg`**: atualizado para o mesmo novo azul institucional.
- **Modo escuro** (`html.dark`): `--primary`/`--primary-dark`/`--primary-bg` recalculados a partir do novo azul institucional, mantendo a mesma lógica de contraste já existente (tons mais claros que o modo claro, para legibilidade sobre fundo escuro) — não os valores antigos, genéricos.
- **`--font`**: `'Inter'` adicionada como primeira preferência, antes das fontes de sistema já existentes (`-apple-system`, `Segoe UI`, etc.), que continuam como fallback.

### Adicionado
- **`--marca-destaque: #FFCD39`** (nova variável CSS) — o amarelo real do Lyceum ("Sunglow"), deliberadamente separado de `--amarelo` (que já existia e continua sendo, sem nenhuma alteração de significado, a cor de status usada por farol, health score e badges de gravidade). `--marca-destaque` deve ser usado apenas em elementos que comunicam identidade de produto, nunca em elementos que representam dado do cliente — para as duas cores amarelas nunca se confundirem visualmente.

### Decisão tomada durante a implementação (divergência documentada da proposta original)
A proposta original sugeria carregar `'Inter'` via Google Fonts. Ao testar o acesso a `fonts.googleapis.com` no momento da implementação, a chamada retornou erro 403 — bloqueada pela lista de domínios permitidos deste ambiente de desenvolvimento. Como não foi possível confirmar que o carregamento funcionaria no navegador do usuário final, e como o projeto já segue deliberadamente o princípio de não depender de CDN externo em runtime (mesmo critério já usado para decidir contra bibliotecas de Kanban em sprint anterior), a implementação final **não inclui** o `<link>` do Google Fonts. `'Inter'` permanece apenas como preferência de fonte — funciona para quem já a tem instalada, sem exigir nenhum download.

### Não alterado
- **Nenhuma cor de status foi tocada**: `--verde`, `--amarelo`, `--vermelho`, `--critico` permanecem exatamente com os mesmos valores hexadecimais de antes — confirmado por teste explícito.
- **Nenhum layout, estrutura de tela ou componente foi alterado** — esta é uma mudança de variáveis de design system (cor e fonte), consumida automaticamente por todos os componentes que já usavam `var(--primary)`, sem exigir nenhuma alteração de HTML ou JS.
- **O logotipo do Lyceum não foi reproduzido** — o Farol continua com seu próprio nome e ícone; apenas a paleta de cores institucional foi alinhada.

### Validado
- Testado visualmente nos dois temas (claro e escuro): sidebar, botões primários, badges de aba ativa — todos refletindo corretamente o novo azul institucional.
- Confirmado por teste explícito que as 4 cores de status (`--verde`, `--amarelo`, `--vermelho`, `--critico`) permanecem com os valores originais, sem nenhuma alteração.
- Bateria de regressão completa (17 rotas, 10 abas do perfil, cliente novo aceitando sinal de risco, matching de importação histórico, menu mobile, modo escuro): **0 erros de console**.

### Limitações conhecidas
- A fonte tipográfica exata usada pelo site institucional do Lyceum não pôde ser confirmada com certeza técnica nesta pesquisa (extração de conteúdo web não captura a declaração exata de `font-family` do CSS de terceiros) — `'Inter'` foi escolhida como alternativa coerente com a intenção descrita pela marca (curvas, fluidez), não como cópia confirmada da fonte real.
- Se o carregamento de `'Inter'` via Google Fonts vier a ser desejado no futuro, a alternativa mais alinhada ao padrão do projeto seria vendorizar os arquivos `.woff2` localmente, mesmo tratamento já dado a Chart.js, SheetJS, PapaParse e Font Awesome.

---

## [v0.9.2] — Sincronização de Dados Mestres (reescrita arquitetural da importação)

**Tipo:** Correção estrutural (não incremental) — substitui a antiga abordagem de "lista de aliases por campo" por um mecanismo de reconhecimento em 3 camadas, com suporte nativo a múltiplos formatos de planilha. Interrompe temporariamente a sprint de Cliente 360° (numerada v0.9.3 — ver `ROADMAP.md` — retomada após esta correção).

### Contexto
Ao reimportar sua planilha oficial na v0.9.1, o usuário reportou que diversos campos continuavam vazios (Modelo, Quantidade de Alunos, Serviços, Plugins, Add-ons) mesmo existindo na planilha. Um diagnóstico baseado exclusivamente na implementação real (não na documentação) identificou 5 causas raiz distintas, todas confirmadas por teste reproduzido — ver `DIAGNOSTICO_SINCRONIZACAO_IMPORTACAO.md`. A causa mais impactante: o mecanismo anterior só reconhecia Serviços/Soluções quando vinham em uma única coluna com nomes concatenados por vírgula — nunca quando cada categoria ou cada item do catálogo tinha sua própria coluna (formato de checklist, comum em planilhas reais de gestão de carteira).

### Decisão de arquitetura
Em vez de continuar expandindo a lista de aliases (abordagem que "resolve o problema de hoje, mas garante o mesmo problema em poucos meses", nas palavras do usuário), o mecanismo foi redesenhado em 3 camadas independentes e testáveis:
- **Camada 1 (Reconhecimento)**: "qual coluna corresponde a este campo?" — múltiplas estratégias em cadeia, confiança decrescente.
- **Camada 2 (Extração)**: "qual é o valor utilizável desta coluna?" — normalização de formato (data, número, enum, texto).
- **Camada 3 (Gravação)**: "o que muda no cadastro?" — mesma regra de sempre (nunca sobrescrever com vazio, nunca perder customização), agora alimentada por um valor já resolvido.

### Adicionado
- **`js/column-matcher.js` (`ColumnMatcher`, novo módulo)** — Camada 1. Quatro estratégias em cadeia: exata, singular/plural (resolve "Plugin" vs. "Plugins" sem listar as duas formas), substring, e fuzzy (reaproveitando `MatchingService.similaridade`, com limiar mais estrito que o usado para nomes de cliente — 0.88 contra 0.84 — porque nomes de coluna são mais curtos e colidem por acaso com mais facilidade). Cada match retorna a estratégia usada e a confiança, para alimentar o diagnóstico.
- **`CAMPOS_SINCRONIZAVEIS` (registro central, dentro de `js/importador.js`)** — um array de definições, um item por campo sincronizável, substituindo os `if`s espalhados que existiam antes. Adicionar um campo novo no futuro passa a ser adicionar uma entrada a este array — nenhuma outra parte do arquivo precisa saber que o campo existe. Inclui, pela primeira vez, reconhecimento de importação para Nome Oficial e Sigla (existiam no modelo desde a v0.8.0/v0.9.0, mas nunca tiveram nenhum código de importação escrito).
- **Detector de 3 modos para Serviços/Plugins/Add-ons** (`detectarColunasDeCatalogo`/`extrairSolucoesDaLinha`, dentro de `js/importador.js`): reconhece simultaneamente (a) uma única coluna com nomes concatenados (formato original), (b) uma coluna por categoria do catálogo, e (c) uma coluna por item do catálogo (checklist, com valores Sim/Não/X). Os três modos não são exclusivos — o resultado final é a união dos itens identificados por qualquer um deles, sem duplicar.
- **Diagnóstico detalhado no resumo final da importação**: nova seção "Diagnóstico detalhado da sincronização", com 3 blocos — campos sincronizados com sucesso (e em quantas linhas), valores identificados mas ignorados (com o motivo textual, ex: "valor 'Híbrido' não reconhecido como Cloud nem On Premise"), e campos não encontrados em nenhuma coluna da planilha.
- **Pré-visualização do mapeamento**: link "Ver quais campos foram reconhecidos nesta planilha", disponível antes de confirmar a importação — mesma informação do diagnóstico final, mas consultável antes de qualquer gravação.

### Corrigido (achados do diagnóstico anterior, todos confirmados resolvidos por teste)
- Serviços/Plugins/Add-ons agora reconhecidos nos 3 formatos possíveis, incluindo o formato de checklist (uma coluna por item) que era a causa mais provável do sintoma relatado.
- Abreviações comuns ("GC", "CS") e variações não previstas ("Qtde Alunos" em vez de "Qtd Alunos") agora reconhecidas — as primeiras por já estarem na lista canônica de nomes, a segunda pela estratégia fuzzy, sem precisar adicionar cada variação manualmente.
- Nome Oficial e Sigla agora reconhecidos na importação (nunca tinham sido, em nenhuma sprint anterior).

### Corrigido durante os próprios testes desta correção (achado real, não do diagnóstico original)
Ao testar a preservação de dados operacionais numa reimportação real, "Modelo" (Cloud/On Premise) apareceu vazio mesmo com a coluna presente na planilha. Investigado: a estratégia de substring do `ColumnMatcher`, na direção "o nome canônico contém o nome da coluna", não tinha nenhum critério de proporção — permitia que uma coluna curta como "Modelo" fosse capturada pelo campo `modeloAtendimento` (nome canônico "Modelo de Atendimento", que contém a palavra "modelo") antes de chegar à sua própria definição de campo. Corrigido exigindo que a coluna cubra pelo menos 40% do tamanho do nome canônico nessa direção — suficiente para abreviações reais ("Resp." dentro de "Responsável"), insuficiente para uma palavra solta ser engolida por um termo muito mais longo que a contém. Testado antes e depois da correção, confirmando que o bug foi resolvido sem quebrar nenhum caso já validado (GC, CS, Qtde Alunos continuam funcionando).

### Não alterado
- Nenhum Service de domínio existente foi modificado (`SolucaoService`, `MatchingService`, `ClienteService` continuam com a mesma API — o novo mecanismo os consome, não os altera).
- O fluxo de matching de **cliente** (`MatchingService.encontrarCliente`, resolução de conflitos, aliases) não foi tocado — esta correção é sobre reconhecimento de campos/colunas, não de clientes.
- Nenhum dado operacional (visitas, SACs, planos, sinais de risco, anotações, documentos, histórico) é gravado ou apagado pela importação — confirmado por teste explícito nesta correção (ver Validado).

### Validado
- Os 4 achados originais do diagnóstico (GC, CS, Ambiente, Qtde Alunos) testados numa única planilha — todos sincronizados corretamente.
- Modo C (checklist) testado isoladamente: 5 itens em colunas separadas com Sim/Não/X — os marcados corretamente identificados, os "Não" corretamente ignorados.
- Modo B (coluna por categoria) testado isoladamente.
- Os 3 modos testados combinados na mesma planilha — nenhuma duplicação entre eles.
- Nome Oficial e Sigla testados e confirmados sincronizados.
- **Preservação de dados operacionais testada explicitamente**: populados visita, SAC, plano, sinal de risco, anotação e documento num cliente: reimportada a planilha; confirmado que todos os 6 tipos de registro permaneceram com a mesma contagem antes/depois, enquanto os dados mestres (modelo, serviços) foram corretamente sincronizados.
- Fluxo de resolução de conflito de importação revalidado com a nova estrutura de dados.
- Pré-visualização do mapeamento testada via UI real.
- **Bug histórico crítico de duplicação de clientes revalidado** com a planilha exata do caso original (Beneficência Portuguesa com acento, CPV truncado, Cesar truncado): 67 → 67 clientes, sem duplicação, valores atualizados corretamente.
- Bateria de regressão completa (17 rotas, 10 abas do perfil, cliente novo aceitando sinal de risco, Catálogo de Soluções com os 19 itens do Seed Data intactos, modo escuro): **0 erros de console**.

### Limitações conhecidas
- A estratégia fuzzy do `ColumnMatcher` não resolve toda e qualquer abreviação — variações que truncam uma palavra no meio (ex: "Resp CS" para "Responsável CS") ficam abaixo do limiar de similaridade e não são reconhecidas automaticamente. "CS" isolado (já na lista canônica) cobre o caso mais comum; truncamentos mais incomuns continuam exigindo que a coluna seja renomeada na planilha ou que o nome canônico seja adicionado à lista.
- O Assistente de Importação (mapeamento manual salvo pelo usuário, mencionado como direcionamento futuro) não foi implementado nesta correção — a arquitetura em 3 camadas foi desenhada para permitir essa evolução sem exigir reescrita (o registro `CAMPOS_SINCRONIZAVEIS` já é o formato de dados que uma tela de mapeamento manual precisaria editar), mas nenhuma tela foi criada.
- Histórico persistente de sincronizações (data, contagens) não foi implementado — o objeto de diagnóstico já é gerado a cada importação, mas vive apenas durante a sessão de importação atual, sem ser persistido.
- Validação com a planilha real oficial do usuário ainda não foi realizada por esta IA (sem acesso ao arquivo) — todos os testes desta correção usaram planilhas construídas para reproduzir os formatos e sintomas já relatados. Recomenda-se que o usuário confirme, com a própria planilha, cada campo esperado, usando o diagnóstico detalhado agora disponível no resumo da importação.

---

## [v0.9.1] — Mecanismo de Seed Data (carga inicial de dados padrão)

**Tipo:** Infraestrutura de inicialização (patch sobre a v0.9.0) + 1 novo Service + 1 novo arquivo de dados — sem alteração de tela, sem alteração de regra de negócio de domínio

### Contexto
O Catálogo de Soluções, introduzido na v0.8.0, nascia com apenas os 3 Serviços originais (Sustentação, Banco de Horas, Apoio Operação) — nenhum Plugin ou Add-on padrão do ecossistema Lyceum era pré-cadastrado, forçando cada instalação a cadastrar manualmente os itens que fazem sentido em qualquer carteira de clientes Lyceum. Esta versão cria um mecanismo centralizado e extensível de Seed Data para resolver isso, e o generaliza para qualquer categoria de dado padrão futura (usuários, configurações), não apenas o Catálogo.

### Achado técnico que motivou o desenho do mecanismo
`_load()` migra `config` com `Object.assign({}, DEFAULT_CONFIG, _db.config)` — um merge de **nível superior apenas**. Isso significa que, se `_db.config.catalogoSolucoes` já existisse (mesmo com poucos itens), ele prevalecia por inteiro sobre qualquer lista maior adicionada depois a `DEFAULT_CONFIG` no código — ou seja, simplesmente adicionar os novos Plugins/Add-ons à lista hardcoded, como as sprints anteriores fizeram para os 3 Serviços, **nunca chegaria a quem já tivesse usado o sistema antes**, mesmo depois de atualizar o código. Esse achado — não hipotético, confirmado testando o cenário real — é o que tornou necessário um mecanismo de mesclagem próprio, não apenas mais itens na lista existente.

### Adicionado
- **`data/seed-defaults.js`** — novo arquivo de dados puros (`window.SEED_DEFAULTS`), separado de `data/seed.js` (que guarda dados extraídos e gerados da planilha de clientes real). Guarda dados **padrão do produto**: valores que fazem sentido em qualquer instalação do Farol, porque o Farol foi concebido especificamente para o ecossistema Lyceum. Nesta versão, contém `catalogoSolucoes`: os 3 Serviços já existentes + 7 Plugins (Boleto Registrado, Cartão, PIX, Nota Fiscal, Assinatura Eletrônica, Diploma, Chatbot) + 9 Add-ons (Integração GED, Cobrafix, Plataforma Vaga de Emprego, Acervo, App Aluno, CRM, Integração LMS/Integração AVA, Plataforma A, Biblioteca) — 19 itens no total, exatamente os citados no pedido.
- **`js/seed-data-service.js` (`SeedDataService`)** — novo Service de domínio, mecanismo central de mesclagem. Função pública principal: `aplicarTodos(config)`, chamada pelo `DataService` na inicialização (tanto para banco novo quanto para banco já salvo). Documentado no próprio arquivo com o passo a passo de como estender para futuras categorias de Seed Data (usuários, configurações padrão), sem exigir mudança na chamada feita pelo `DataService`.
- **`config._seedAplicado`** (novo campo interno, não exibido em nenhuma tela) — registro dos nomes normalizados que o Seed Data já introduziu alguma vez no catálogo, por categoria. É o que permite diferenciar "este item nunca existiu" de "este item existiu e foi removido pelo usuário" — sem esse registro, uma remoção deliberada seria desfeita no carregamento seguinte.

### Comportamento do mecanismo de mesclagem
- **Nunca duplica**: cada item padrão só é adicionado se um item com o mesmo nome (normalizado — ignora acento e caixa) ainda não existir no catálogo atual.
- **Nunca sobrescreve customização**: um item já cadastrado (seja ele um dos 3 Serviços originais ou algo que o usuário tenha adicionado manualmente) nunca é alterado.
- **Respeita remoção deliberada**: se o usuário remover um item que o seed introduziu (ex: apagar "PIX" do catálogo), ele **não reaparece** em carregamentos seguintes — a remoção é permanente, exatamente como qualquer outra decisão de dados do usuário. Isso foi um achado durante os próprios testes desta sprint: a primeira versão da lógica de mesclagem comparava apenas "existe agora?", sem registrar "já existiu?", e por isso desfazia remoções do usuário sem querer — corrigido antes de ser considerado concluído.
- **Roda a cada carregamento**, não só na primeira execução — é uma comparação barata (nomes já normalizados, sem laços custosos), e garante que expansões futuras do seed padrão (mais Plugins/Add-ons adicionados ao código depois) cheguem automaticamente a quem já usa o sistema, sem exigir reset.

### Alterado
- **`js/data-service.js`**: `DEFAULT_CONFIG.catalogoSolucoes` deixa de ter a lista hardcoded de 3 Serviços — nasce vazio (`[]`), porque `SeedDataService` é agora a única fonte de verdade sobre o catálogo padrão. `_buildFromSeed()` (banco novo) e `_load()` (banco já salvo) passam a chamar `SeedDataService.aplicarTodos(config)` no mesmo ponto onde o merge de config já acontecia — os dois caminhos de inicialização produzem exatamente o mesmo resultado.
- **`index.html`**: `data/seed-defaults.js` registrado junto a `data/seed.js`; `js/seed-data-service.js` registrado após `utils.js`/`origem-ref.js` e antes de `data-service.js`, que passa a depender dele.

### Não alterado
- Nenhuma tela foi alterada — a aba "Catálogo de Soluções" em Configurações continua exatamente como estava, agora simplesmente exibindo 19 itens em vez de 3 (ou os itens que o usuário já tinha, mais os que faltavam).
- `SolucaoService` não foi alterado — continua com a mesma API, apenas operando sobre um catálogo maior.
- Nenhuma regra de negócio de cliente, risco, visita, plano ou qualquer outro domínio foi tocada.

### Validado
- Banco novo: catálogo nasce com os 19 itens corretos, na ordem esperada (Serviços, depois Plugins, depois Add-ons), confirmado tanto via `Storage.getConfig()` quanto na tela real de Configurações.
- Banco já existente simulando o cenário real de quem usou o sistema antes desta versão (catálogo com só os 3 Serviços + 1 item customizado pelo usuário): após recarregar a página (não apenas na mesma sessão — um reload real, forçando `_load()` do zero), os 16 itens novos foram adicionados, o item customizado do usuário foi preservado intacto, e a persistência em `localStorage` foi confirmada diretamente (não apenas em memória).
- **Cenário crítico de remoção testado e corrigido**: removido "PIX" via `SolucaoService.remover()`, recarregada a página — confirmado que "PIX" não reaparece, enquanto os demais 18 itens do seed permanecem intactos.
- Readição manual de um item previamente removido (mesmo nome) testada: funciona normalmente, sem duplicar.
- Bateria de regressão completa (17 rotas, 7 abas de Configurações, 10 abas do perfil): **0 erros de console**.
- Regressão crítica revalidada: cliente novo aceita sinal de risco; matching de importação (Beneficência/CPV) continua funcionando; `SolucaoService.listarServicos()`/`listarSolucoesProduto()` refletem corretamente o catálogo ampliado (3 e 16, respectivamente); menu mobile (corrigido na v0.9.0) continua funcional.
- Um falso negativo do próprio script de teste foi investigado durante esta sprint: um teste que verificava o conteúdo da aba "Catálogo" após navegar por todas as 7 abas de Configurações em sequência falhou porque verificava `page.content()` depois de já ter clicado em "Sobre" (a última aba do loop) — não um bug do sistema. Reproduzido isoladamente e confirmado que a aba mostra os 19 itens corretamente quando é, de fato, a última clicada.

### Limitações conhecidas
- **Usuários e configurações padrão (pesos de Health Score, domínios) continuam vivendo em `data-service.js`** (`SEED_USUARIOS`, `DEFAULT_CONFIG`), não foram migrados para `SeedDataService` nesta sprint — o escopo foi restrito ao Catálogo de Soluções, conforme pedido. O mecanismo já está desenhado para receber essas categorias no futuro sem exigir mudança na chamada feita pelo `DataService`.
- **A categoria "Macrofuncionalidade" não recebeu nenhum item padrão** — o pedido só especificou itens para Serviço, Plugin e Add-on. A categoria continua disponível para cadastro manual.
- **`config._seedAplicado` cresce (ainda que muito pouco) a cada nova categoria de seed futura** — é um registro pequeno (só nomes normalizados), sem impacto de performance esperado, mas vale ter em mente se o número de categorias de seed crescer muito no futuro.
- Todas as limitações registradas em sprints anteriores permanecem válidas — consulte `ROADMAP.md` para o histórico completo.

---

## [v0.9.0] — Central de Informações do Cliente (enriquecimento de cadastro e qualidade de dados)

**Tipo:** Enriquecimento de modelo de dados + evolução de tela existente + correção de 2 bugs pré-existentes encontrados durante a revisão de qualidade — **sem novos dashboards, sem Oportunidades CS, sem inteligência artificial (explicitamente fora de escopo, conforme pedido)**

### Contexto
Esta sprint aprofunda a Central de Informações do Cliente introduzida na v0.8.0, acrescentando campos que a v0.8.0 ainda não cobria, ensinando o módulo de Importação a reconhecer esses campos automaticamente (com aliases para nomes de coluna equivalentes), e evoluindo o Resumo Executivo para consolidar tudo em um único lugar. O objetivo declarado — "tornar o Farol a principal fonte de consulta do CS" — é o mesmo da v0.8.0; esta sprint é uma segunda passada de profundidade, não um módulo novo.

### Adicionado — Modelo de dados
- **`cadastro.nomeCurto`** (novo campo, string) — versão compacta do nome do cliente para espaços reduzidos (gráficos, notificações), distinto de `nome` (Nome de Exibição, já usado em toda a interface) e de `sigla` (acrônimo formal).
- **`cadastro.contrato.proximaRenovacao`** (novo campo, data) — distinto de `dataFimVigencia`: permite registrar uma data de renovação prevista que pode diferir do fim da vigência atual (ex: renovação antecipada).
- **`config.ufsBrasil`** — lista fechada com as 27 UFs do Brasil, adicionada a `DEFAULT_CONFIG` no mesmo padrão de `modelosImplantacao`/`statusContrato`.
- Ambos os campos novos populados com defaults nos 67 clientes do seed, em clientes criados manualmente, e retroativamente em bancos já salvos — mesmo mecanismo de `_defaultInfoComercial()` já usado desde a v0.8.0, sem exigir migração adicional.

### Alterado — Página do Cliente
- **Modal "Editar Informações Comerciais"**: campo Nome Curto adicionado; campo UF trocado de `<input>` de texto livre para `<select>` com as 27 UFs; campo Próxima Renovação adicionado ao bloco de Contrato. Layout reorganizado (UF e Modelo agora nas mesma linha; Sigla e Cidade também) para corrigir um problema real encontrado durante a revisão de UX: o campo UF, sozinho em sua própria linha, deixava metade do espaço do modal vazio.
- **Central de Informações (cards de leitura)**: Nome Curto e Próxima Renovação agora exibidos nos cards "Informações Gerais" e "Contrato", respectivamente.
- **Resumo Executivo, reescrito**: passa a consolidar em um único lugar — sem precisar navegar por outras abas — informações comerciais resumidas (modelo, contrato, serviços, soluções), sinais de risco ativos (via `RiscoService`, já existente desde a v0.10.0), as 3 anotações mais recentes, última visita e última reunião (distinguidas pelo campo `visita.tipo`), e próximos compromissos (renomeado de "Próximas visitas" para refletir que também inclui reuniões). Nenhuma lógica de agregação nova foi criada — todas as funções consumidas já existiam em Services de sprints anteriores.

### Alterado — Importação
- **`mapearColunas()` estendido** com reconhecimento automático de Cidade, UF, Modelo (Cloud/On Premise), Quantidade de Alunos, Status do Contrato, Datas de Contrato (início/fim/próxima renovação) e Serviços/Soluções Contratados — cada um com múltiplos aliases de nome de coluna, incluindo explicitamente os exemplos citados no pedido ("Município" para Cidade, "Ambiente" para Modelo, "Qtd Alunos" para Quantidade de Alunos).
- **Novas funções auxiliares**: `normalizarModelo()` (resolve texto livre para `'Cloud'`/`'On Premise'`, sem inventar valor quando não reconhece), `normalizarData()` (aceita ISO, formato brasileiro DD/MM/AAAA, e datas seriais do Excel), `resolverNomesDoCatalogo()` (resolve nomes de serviço/solução em texto livre, separados por vírgula ou ponto-e-vírgula, para os IDs já existentes no Catálogo de Soluções — **nunca cria solução nova durante a importação**, conforme pedido explícito de "não duplicar cadastros").
- **`aplicarLinha()` estendido**: todos os campos novos aplicados com o mesmo princípio condicional já usado para os campos existentes — só sobrescreve quando a planilha traz um valor não vazio, reconhecido e diferente do já cadastrado; nunca apaga dado bom com célula vazia ou valor não reconhecido. Contrato é mesclado (`Object.assign`) com o objeto já existente, não substituído — uma planilha que só traz "Status do Contrato" não apaga datas já cadastradas manualmente.
- **`Utils.uniq()` (novo utilitário)** — deduplicação de array, usado para evitar que reimportações dupliquem IDs de serviço/solução já vinculados ao cliente.

### Corrigido (achados reais de qualidade, encontrados durante a revisão desta sprint)
- **Ambiguidade de coluna no importador**: uma planilha com a coluna "Modelo de Atendimento" também era capturada pelo alias genérico `'modelo'` do novo campo `colModelo` (Cloud/On Premise), por causa de correspondência por substring. Corrigido `findCol()` para aceitar exclusão de colunas já atribuídas a outro campo — `colModeloAtendimento` é resolvido primeiro e excluído da busca de `colModelo`.
- **Bug de responsividade pré-existente, não desta sprint, mas encontrado durante a revisão de UX pedida no item 8**: o botão de abrir o menu mobile (`#btn-mobile-menu`) existia no HTML desde sprints muito anteriores, mas nunca teve CSS que o exibisse nem JavaScript que o conectasse à sidebar — abaixo de 900px de largura, a navegação inteira do sistema ficava inacessível (a sidebar já era escondida por `display: none` nesse breakpoint, mas nada a reabria). Corrigido: CSS agora exibe o botão nesse breakpoint, e listeners novos abrem/fecham a sidebar (com fechamento automático ao navegar ou clicar fora, padrão esperado de qualquer menu mobile).
- **Placeholder ambíguo do campo "Nome Curto"**: o texto original ("Nome curto para uso interno") não deixava clara a diferença de propósito frente a "Nome de Exibição" já existente. Corrigido para "Versão compacta p/ espaços reduzidos (gráficos, notificações)".

### Não implementado nesta sprint (explicitamente fora de escopo, conforme pedido)
- Módulo de Oportunidades CS.
- Novos dashboards ou indicadores agregados sobre os campos desta sprint.
- Qualquer inteligência automática (insights, detecções, alertas) sobre os campos novos.

### Validado
- Bateria de regressão completa (17 rotas, 7 abas de Configurações, 10 abas do perfil do cliente): **0 erros de console**.
- Fluxo completo testado via UI real: salvar Nome Curto, UF (select), Próxima Renovação — confirmados persistidos e exibidos corretamente nos cards de leitura.
- Importação testada com uma planilha usando **exatamente os aliases citados no pedido** ("Município", "Ambiente", "Qtd Alunos") — todos os campos reconhecidos e convertidos corretamente, incluindo resolução de "Sustentação, Banco de Horas" (texto livre) para os IDs corretos do Catálogo de Soluções.
- Reimportação do mesmo arquivo testada explicitamente: não duplica cliente, não duplica IDs de serviço já vinculado.
- Correção de ambiguidade de coluna testada com os dois cenários (planilha com "Modelo de Atendimento" e "Ambiente" separados; planilha só com "Modelo") — ambos resolvidos corretamente após a correção.
- Menu mobile testado de ponta a ponta: botão visível e funcional em viewport ≤900px, oculto em desktop (sem regressão), sidebar abre/fecha corretamente ao navegar.
- Regressão crítica revalidada: cliente novo criado via UI aceita sinal de risco sem erro; matching de importação (Beneficência/CPV) continua resolvendo automaticamente.

### Limitações conhecidas
- **`cadastro.nomeCurto` ainda não é consumido em nenhuma outra tela** (Timeline, Feed, Busca Global) além do modal de edição e do card de leitura na Central de Informações — é um campo estrutural, pronto para uso futuro em contextos de espaço reduzido, mas sem consumidor real ainda nesta sprint.
- **A correção do menu mobile não foi um pedido explícito desta sprint** — foi um achado durante a revisão de responsividade pedida no item 8, corrigido por ser um bug severo (navegação completamente inacessível abaixo de 900px) que seria irresponsável deixar sem correção uma vez encontrado.
- **`resolverNomesDoCatalogo()` exige correspondência exata de nome (normalizado, sem acento/caixa)** — não usa fuzzy matching como o `MatchingService` de clientes. Uma planilha que grafar "Sustentacão" (sem crase) ou truncar o nome do serviço não será reconhecida. Aceitável nesta sprint porque o Catálogo de Soluções é pequeno e os nomes são definidos internamente (não vêm de fonte externa variável como nomes de cliente); se o Catálogo crescer com nomes mais variados, vale reavaliar.
- Todas as limitações registradas em sprints anteriores permanecem válidas — consulte `ROADMAP.md` para o histórico completo.

---

## [v0.8.0] — Evolução da Página do Cliente (Central de Informações)

**Tipo:** Funcionalidade nova (reorganização de tela existente) + 1 novo Service de domínio + integração em Timeline e Dashboard Executivo

### Contexto
Esta sprint transforma a Página do Cliente na principal fonte de consulta do Customer Success, eliminando a necessidade de consultar planilhas externas para entender a situação comercial de um cliente. Não é um módulo novo — é uma evolução da tela já existente, consolidando informações gerais, modelo de implantação, licenciamento, contrato e soluções contratadas em cards elegantes, com edição via modais dedicados.

### Decisões de modelagem (alinhadas antes da implementação)
- **`cadastro.nome` permanece o "Nome de Exibição"** (compatibilidade total com busca, telas e exportação já existentes); `nomeOficial` é campo novo, adicional.
- **"Serviços Contratados" e "Soluções Contratadas" foram fundidos em um único Catálogo de Soluções**, cadastrável em Configurações, categorizável (Serviço, Macrofuncionalidade, Plugin, Add-on) — o pedido original tratava os dois como cards separados, mas são o mesmo conceito estrutural.
- **Licenciamento nasce como array** `[{ tipo, quantidade }]`, não como campo único, para suportar múltiplos tipos de licença no futuro sem precisar migrar dado depois.

### Adicionado — Modelo de dados
- **Novos campos no cadastro do cliente**: `nomeOficial`, `sigla`, `cidade`, `uf`, `modelo` (`'Cloud'`|`'On Premise'`), `licenciamento` (array), `contrato` (`{ status, dataInicioVigencia, dataFimVigencia, observacoes }`), `servicosContratados` (array de IDs), `solucoesContratadas` (array de IDs). Populados com defaults vazios/nulos nos 67 clientes do seed, em clientes criados manualmente, e retroativamente em bancos já salvos — sem sobrescrever nenhum dado existente.
- **`DEFAULT_CONFIG` estendido** com `modelosImplantacao` (Cloud/On Premise), `statusContrato` (5 status), `tiposLicenciamento`, `categoriasSolucao` (4 categorias) e `catalogoSolucoes` (populado com os 3 serviços já citados no pedido: Sustentação, Banco de Horas, Apoio Operação).

### Corrigido durante a implementação
- **Bug real pré-existente em `createCliente`**: a função não incluía `sinaisRisco: []` desde a sprint de Sinais de Risco (v0.10.0) — nunca tinha sido notado porque ninguém havia testado "criar cliente novo → criar sinal de risco nele" antes desta sprint. Corrigido e testado explicitamente.

### Adicionado — Service de domínio
- **`js/solucao-service.js` (`SolucaoService`)** — CRUD completo do Catálogo de Soluções (criar, atualizar, ativar, desativar, remover), com validação de nome duplicado (case-insensitive). Funções de vínculo com cliente: `servicosDoCliente`, `solucoesDoCliente`, `solucoesDoClientePorCategoria`, `possuiSolucao`. Nunca acessa `localStorage` diretamente — consome `Storage.getConfig()`/`Storage.updateConfig()`.

### Adicionado — Tela
- **Central de Informações** na Página do Cliente: 5 cards (Informações Gerais, Modelo & Licenciamento, Contrato, Serviços Contratados, Soluções Contratadas), com badges e ícones, posicionados entre o cabeçalho existente e as abas — sem remover nenhuma informação já exibida.
- **Modal "Editar Informações Comerciais"**: nome oficial, sigla, cidade/UF, modelo, alunos contratados, dados de contrato — separado do modal de "Editar cadastro" já existente, para manter cada modal focado.
- **Modal "Gerenciar Soluções"**: checkboxes de serviços e soluções por categoria, alimentados dinamicamente pelo Catálogo.
- **Nova aba "Catálogo de Soluções" em Configurações**: cadastrar, ativar, desativar e categorizar soluções — toda solução cadastrada fica disponível automaticamente para qualquer cliente, sem alteração de código.

### Integrações realizadas
1. **Timeline**: 3 novos eventos agrupados (informações gerais/modelo, contrato, soluções) — a auditoria campo a campo já existente em `ClienteService.atualizarCadastro()` é reaproveitada e agrupada por minuto, para que salvar um modal inteiro gere um único evento na Timeline, não um por campo alterado.
2. **Dashboard Executivo**: nova seção "Informações Comerciais" com 8 KPIs (clientes Cloud/On Premise, total de alunos contratados, contratos em renovação, contratos vencendo em 90 dias, clientes com cada um dos 3 serviços) e 2 gráficos (Cloud x On Premise, distribuição por Macrofuncionalidade/Plugin/Add-on).

### Preparação para Oportunidades (estrutura, sem inteligência — conforme pedido)
Os 6 exemplos de identificação futura de oportunidades citados no pedido (cliente com Banco de Horas sem Sustentação, cliente On Premise, cliente sem determinado Plugin/Add-on, cliente em renovação, cliente com muitos alunos e poucos módulos) são todos consultas triviais sobre os campos já modelados nesta sprint (`servicosContratados`, `solucoesContratadas`, `modelo`, `contrato.status`, `licenciamento`). Confirmado que a estrutura está pronta, mas **nenhuma lógica de detecção foi implementada** — é dependência explícita da v0.9.0 (Oportunidades CS).

### Não alterado
- Nenhuma regra de negócio de cálculo (Health Score, Insights, Matching) foi tocada.
- Nenhuma tela de sub-coleção (Visitas, SACs, Planos, Sinais de Risco) foi alterada.
- O cabeçalho original da Página do Cliente (nome, badges, Health Score, valores) foi preservado — a Central de Informações foi adicionada, não substituiu nada.

### Validado
- Bateria de regressão completa (17 rotas, 7 abas de Configurações incluindo o novo Catálogo, 10 abas do perfil do cliente): **0 erros de console**.
- Fluxo completo testado via UI real: salvar informações comerciais, gerenciar soluções, confirmar que a Timeline agrupa corretamente (1 evento por modal salvo, não N eventos por campo).
- Dashboard Executivo testado com dados reais populados via console: todos os 8 KPIs e os 2 gráficos confirmados corretos.
- Regressão crítica revalidada: cliente novo criado via UI aceita sinal de risco sem erro (confirma a correção da lacuna pré-existente); matching de importação (Beneficência/CPV) continua resolvendo automaticamente.
- Revisão visual: ajuste de `align-items: start` no grid da Central de Informações, para que cards com pouco conteúdo não se estiquem de forma desigual ao lado de cards com texto longo (ex: observações de contrato).

### Limitações conhecidas
- **Nenhum Service dedicado para os indicadores comerciais do Dashboard Executivo** — são contagens simples calculadas inline sobre `cadastro.modelo`/`licenciamento`/`contrato`/`servicosContratados`, no mesmo padrão de outros KPIs desse dashboard que também não têm Service próprio (ex: `estrategicos`, `semVisita`). Não foi criado um `DashboardInfoComercialService` porque o volume de lógica não justificava nesta sprint.
- **Preparação para Oportunidades é apenas estrutural** — os 6 exemplos citados no pedido são possíveis de consultar, mas nenhuma detecção automática, insight ou alerta foi implementado. Ver seção acima.
- **`SolucaoService.remover()` não remove o vínculo de clientes que já possuem a solução** — preserva o histórico de "o cliente teve isso contratado" em vez de apagar silenciosamente; a tela resolve o vínculo por ID e trata "não encontrado no catálogo" ao exibir.

---

## [v0.7.0] — Preparação estrutural: Entidade Usuário + Padrão de Referência de Origem

**Tipo:** Preparação arquitetural (sem funcionalidades novas, sem alteração de telas, sem alteração de regras de negócio) — implementa os itens de Alta Prioridade 1 e 2 do `REVISAO_ARQUITETURAL_pre-v0.15.0.md`

### Contexto
A revisão arquitetural realizada antes do início da v0.9.0 (Oportunidades CS) identificou duas decisões de modelagem que, se adiadas, fariam a sprint de Oportunidades nascer sobre uma base frágil: (1) ausência de uma entidade própria para representar pessoas do sistema, e (2) ausência de um padrão único de referência entre entidades relacionadas. Esta entrega resolve as duas, sem tocar em nenhuma tela nem em nenhuma regra de negócio existente.

### Adicionado — 1. Entidade Usuário
- **`js/usuario-service.js` (`UsuarioService`)** — novo Service de domínio: `listar`, `listarAtivos`, `obterPorId`, `encontrarPorNome` (busca por igualdade exata — ver limitação), `criar`, `atualizar`, `remover`, `validar`. Nunca acessa `localStorage` diretamente.
- **`DataService` estendido**: nova coleção `usuarios` (formato `{ id, nome, email, cargo, ativo, avatar }`), com `getUsuarios/getUsuarioById/createUsuario/updateUsuario/deleteUsuario`. Populada a partir dos 7 nomes reais já usados como `responsavelCS`/`gerenteContas` no seed original (Bianca Weber, Letícia Beulke, Douglas como "Responsável CS"; Karen Cabral, Leticia Mecatti, Fernanda Souza, Vanessa Mochi como "Gerente de Contas" — papéis confirmados por contagem real nos dados, sem ambiguidade).
- **Migração retroativa**: os 67 clientes já existentes no seed, e qualquer base já salva em `localStorage`, recebem automaticamente o novo campo `cadastro.responsavelCSId`, vinculado ao usuário correspondente quando o nome em `responsavelCS` bate exatamente com um usuário cadastrado.
- **`ClienteService.criar()` e `.atualizarCadastro()`** passaram a preencher `responsavelCSId` automaticamente sempre que `responsavelCS` é definido ou alterado, via nova função privada `vincularUsuarioPorNome()`.

### Adicionado — 2. Padrão de referência de origem
- **`js/origem-ref.js` (`OrigemRef`)** — utilitário puro, sem estado, sem acesso a dados. Formato padrão: `{ tipo, id }` ou `null`. Funções: `criar(tipo, id)`, `valida(origem)`, `resolver(cliente, origem)`, `labelTipo(tipo)`. Documentado no próprio arquivo como o padrão a ser reutilizado por Oportunidades, Sinais de Risco, Timeline, Preparação para Reuniões, Cliente 360° e módulos futuros.
- **`RiscoService` passou a preencher `sinal.origem`** automaticamente a partir de `planoAcaoId`, em paralelo — o campo antigo não foi removido nem renomeado, e a tela `riscos.js` não foi alterada.

### Não alterado (garantia de compatibilidade)
- **Nenhuma tela foi alterada.** A interface continua exibindo apenas o nome do usuário (string), exatamente como antes.
- **`cadastro.responsavelCS`/`cadastro.gerenteContas` (strings) não foram removidos, renomeados nem deixaram de ser a fonte usada por qualquer tela existente** — `responsavelCSId` é um campo adicional, não um substituto.
- **`sinalRisco.planoAcaoId` não foi removido nem renomeado** — continua sendo o campo real lido/escrito por `riscos.js`. `origem` é um campo novo, em paralelo.
- **`config.usuarioAtual` (string, "quem está logado") não foi alterado** — decisão deliberada, documentada no `UsuarioService`, para não misturar "sessão atual" com "cadastro de pessoas" nesta etapa preparatória.
- Nenhuma regra de negócio de cálculo (Health Score, Insights, Matching) foi tocada.

### Validado
- Bateria de regressão completa (17 rotas, 10 abas do perfil, criação de cliente com vínculo automático de gerente, CRUD de Visita/SAC/Sinal de Risco via lista global, revalidação do matching crítico de importação, aba Sobre, modo escuro): **0 erros de console**.
- Vínculo retroativo testado: 17 dos 67 clientes do seed vinculados corretamente a um usuário; os 50 restantes confirmados como exatamente os casos `"A definir"` ou `null` (não é falha — não há usuário a vincular nesses casos).
- Fluxo completo testado via UI real (criar plano → criar sinal de risco vinculado ao plano pela tela): vínculo continua visível na tela exatamente como antes, e `origem` é gravada corretamente nos bastidores sem a tela precisar saber.
- Testado explicitamente que um sinal de risco sem plano vinculado grava `origem: null` (não um objeto com campos vazios).

### Limitações conhecidas
- **`UsuarioService.encontrarPorNome` usa igualdade exata de string, não busca fuzzy** (diferente do `MatchingService` usado para clientes). Documentado como aceitável nesta etapa porque o volume de usuários é pequeno e cadastrado manualmente — se usuários vierem a ser importados/sincronizados de fonte externa no futuro, vale reavaliar.
- **`config.usuarioAtual` continua sendo uma string separada da entidade `Usuario`** — não há hoje uma tela de "login" ou seleção de usuário atual a partir da nova coleção. Fora do escopo desta preparação.
- **`planoAcaoId` e `origem` coexistem em Sinal de Risco** — nenhum foi depreciado formalmente. Uma limpeza futura (usar só `origem` e derivar `planoAcaoId` dele quando `tipo === 'plano'`) é possível, mas não foi feita agora para não alterar a tela.

---

## [v0.10.1] — Auditoria Completa / Regressão Sistêmica

**Tipo:** Auditoria e testes (sem funcionalidades novas) — validação de tudo entregue nas versões v0.5.0 a v0.10.0

### Contexto
Esta sprint não adiciona funcionalidades. O objetivo foi auditar sistematicamente tudo o que foi construído até a v0.10.0 (Sinais de Risco), com evidência real de teste (nunca apenas leitura de código), documentar os resultados numa matriz de rastreabilidade, e corrigir apenas o que a auditoria de fato encontrasse como problema real.

### Adicionado
- **`CHECKLIST_FUNCIONAL_v0.10.1.md`** — checklist de 108 itens, extraído da estrutura real do código (rotas do roteador, abas da Página do Cliente, Services existentes), cobrindo Navegação, Meu Dia/Feed, Minha Carteira, Dashboards, Visão da Carteira, Página do Cliente (10 abas), telas globais de sub-coleção, Timeline, Agenda, Farol da Carteira, Health Score, Insights, Relatórios, Importação, Configurações e integridade arquitetural.
- **`MATRIZ_RASTREABILIDADE_v0.10.1.md`** — resultado de cada um dos 108 itens, com evidência (dados reais injetados, HTML renderizado inspecionado, downloads confirmados), não apenas "passou/falhou".

### Corrigido
- **Nomes de arquivo de exportação da Visão da Carteira** (`carteira_cs_lyceum.csv`/`.xlsx`) atualizados para `carteira_farol.csv`/`.xlsx`. Era a única ocorrência restante da marca antiga em toda a aplicação (confirmado por busca sistemática em todos os módulos de exportação) — o backup já tinha sido corrigido na v0.5.0, mas esses dois pontos específicos da Carteira haviam passado sem correção.

### Investigado e descartado (falsos negativos de teste, sistema correto — documentados com transparência)
- **CART-06** (indicador visual de sinal de risco na Carteira): um teste automatizado reportou ausência do indicador na primeira execução. Investigação: reproduzi a sequência exata três vezes de forma isolada — nas três, o indicador estava presente no HTML renderizado. Concluído como falha intermitente do próprio script de teste (timing entre passos), não do sistema. Mesmo padrão de transparência do caso do seletor `.card` documentado no fechamento da v0.10.0.
- **IMP-03** (conflito de importação): a primeira tentativa usou um par de nomes que na verdade é um match automático correto por prefixo (85% de confiança) — não deveria gerar conflito, e não gerou. Não era um bug; era calibração incorreta do cenário de teste. Refeito com um caso de ambiguidade genuína (dois candidatos com score empatado): conflito gerado corretamente.
- **IMP-06** ("decidir depois" na importação): a primeira tentativa reaproveitou uma base onde o cliente do teste já havia sido criado por um caso anterior, então a reimportação corretamente não gerou conflito de novo. Refeito com base isolada: confirmado que "decidir depois" não grava nada e o conflito reaparece identicamente na reimportação seguinte.

### Confirmado que continua funcionando corretamente (achados de sprints anteriores revalidados)
- **Correção de duplicação de clientes na importação** (correção crítica, anterior ao versionamento formal): reimportada a planilha exata do bug original (Beneficência Portuguesa, CPV, Cesar) — resultado 67→67 clientes, sem duplicação, valores atualizados corretamente nos três casos.
- **Detector de "sem visita" no Feed Inteligente** (bug corrigido na v0.6.0/"Meu Dia"): confirmado que clientes nunca visitados continuam gerando evento no feed (7 eventos na base seed), não sendo omitidos.
- **Tradução de exibição do segmento** "Revelante"→"Relevante": confirmado que o dado interno permanece `"Revelante"` mesmo após reset/restore de backup — a tradução é só de camada de apresentação.

### Não alterado
- Nenhuma regra de negócio, Service, modelo de dados ou fluxo de tela foi alterado nesta sprint além da correção pontual de nome de arquivo acima. Esta é, por definição, uma sprint de validação.

### Validado
- Bateria de regressão completa (17 rotas, 10 abas do perfil, exportação com nome corrigido, CRUD de visita, modo escuro): **0 erros de console**.
- 108/108 itens do checklist funcional executados com evidência real: 106 confirmados corretos diretamente, 3 confirmados corretos após investigação de falso negativo do próprio teste, 1 achado real corrigido.

---

## [v0.10.0] — Sprint "Sinais de Risco": módulo completo de gestão de risco percebido pelo CS

**Tipo:** Funcionalidade nova (módulo completo) + 3 novos Services de domínio + integração em 8 telas existentes

### Contexto
Esta sprint adiciona um módulo de **Sinais de Risco**: registros estruturados de fatos percebidos pelo Customer Success durante o relacionamento com o cliente (ex: "cliente informou que está avaliando concorrentes", "cliente perdeu patrocinador interno") que merecem acompanhamento até serem resolvidos. O módulo **complementa** Farol, Health Score e Insights — não os substitui — transformando conhecimento tácito do CS em informação estruturada e acionável.

### Adicionado — Modelo de dados
- **Nova sub-coleção `sinaisRisco`** em cada cliente, seguindo o mesmo padrão de Visita/SAC/Plano/Anotação/Documento (mesma migração automática para bancos já salvos, mesmo uso de `DataService.addSubItem/updateSubItem/deleteSubItem`).
- **`DEFAULT_CONFIG` estendido** com `categoriasSinalRisco` (5: Comercial, Relacionamento, Engajamento, Operacional, Outro), `tiposSinalRiscoPorCategoria` (8+7+5+5 tipos fiéis aos exemplos do pedido), `gravidadesSinalRisco` (Baixa/Média/Alta/Crítica) e `statusSinalRisco` (Identificado/Em acompanhamento/Resolvido/Encerrado sem ação).

### Adicionado — Services de domínio (pedidos explicitamente na arquitetura da sprint)
- **`js/risco-service.js` (`RiscoService`)** — CRUD completo do ciclo de vida do sinal. Validação de negócio (categoria "Outro" exige descrição; demais categorias exigem tipo). Toda mudança de status/gravidade/plano vinculado gera entrada própria no histórico de auditoria do cliente — nenhuma alteração apaga informação anterior, conforme exigido. Cálculo de gravidade máxima ativa por cliente (usado por Carteira, Dashboard e Feed).
- **`js/dashboard-risco-service.js` (`DashboardRiscoService`)** — agregações para exibição: painel completo (contagens por categoria/gravidade/status, ranking de tipos, ranking de clientes por quantidade de sinais, tempo médio de resolução) e evolução mensal.
- **`js/insight-risco-service.js` (`InsightRiscoService`)** — 5 dos 6 insights automáticos pedidos: múltiplos sinais ativos, múltiplos sinais críticos, cliente estratégico com risco elevado, risco sem plano de ação, risco comercial sem visita recente. O 6º (risco + oportunidade comercial simultânea) está formalmente registrado como dependência ausente — ver Limitações.
- Todos os três Services seguem a mesma regra arquitetural da base: nunca acessam `localStorage`/`DataService` fora do escopo documentado, e nenhuma tela acessa dados diretamente — apenas consomem os Services.

### Adicionado — Tela
- **`js/riscos.js` (`Riscos`)** — lista global de Sinais de Risco (com KPIs e tabela) e aba por cliente (com KPIs, cards detalhados e ações). Modal de criação/edição com o campo Tipo populado dinamicamente pela Categoria escolhida (e desabilitado/com descrição obrigatória quando a categoria é "Outro"). Modal dedicado de encerramento (Resolvido / Encerrado sem ação + observações finais).
- **Nova rota `riscos`** na navegação principal (seção Operação), com badge de sinais críticos na sidebar.

### Integrações realizadas (8 pontos, todos pedidos explicitamente)
1. **Página do Cliente** — nova aba "Sinais de Risco" com badge de contagem; destaque visual no cabeçalho do cliente (badge clicável) quando há sinal ativo, com a gravidade máxima.
2. **Visão da Carteira** — nova coluna "Sinais de Risco" + indicador visual (emoji por gravidade: 🔴 Crítica, 🟠 Alta, 🟡 Média, ⚪ Baixa) junto ao nome do cliente em toda a tabela.
3. **Timeline** — 4 novos tipos de evento gerados automaticamente: sinal identificado, gravidade/status alterado, sinal resolvido, sinal encerrado sem ação.
4. **Feed Inteligente / Meu Dia** — novo detector `detectarSinaisRisco` no `FeedService`, com prioridade máxima (empatada com "cliente crítico") e severidade proporcional à gravidade real do sinal.
5. **Dashboard** — nova seção com 5 KPIs e 2 gráficos (por categoria, por gravidade).
6. **Dashboard Executivo** — 4 KPIs voltados à liderança (receita com sinal ativo, clientes com sinal crítico, tempo médio de resolução) + ranking de clientes com mais sinais + gráfico de categoria.
7. **Insights** — `InsightRiscoService` mesclado ao motor de insights existente, com nova aba "Sinais de Risco" na tela.
8. **Pesquisa Global** — emoji de gravidade nos resultados da busca.
9. **Agenda** — nova aba "Revisão de riscos", com sinais cuja `dataRevisao` está vencida destacados visualmente.

### Não implementado nesta sprint (dependência ausente, registrada no ROADMAP)
- **Integração com "Oportunidades CS"** — esse módulo não existe no sistema (confirmado por busca no código antes de iniciar a sprint). O insight #6 pedido ("sinais de risco e oportunidade comercial simultaneamente") e qualquer outra menção a Oportunidades no pedido original não foram implementados — apenas documentados como dependência futura (v0.9.0).

### Corrigido durante a implementação
- Nenhum bug de regressão foi introduzido; um teste automatizado que sinalizou falha durante a bateria foi investigado e confirmado como erro do próprio script de teste (seletor CSS genérico capturando o primeiro `.card` da página em vez do card do sinal), não do sistema — ver relatório da sprint para o traço completo da investigação.

### Validado
- Bateria de regressão completa: 17 rotas, 10 abas do perfil do cliente (incluindo a nova "Sinais de Risco"), fluxo completo criar→editar→encerrar sinal de risco, CRUD de visita (regressão das fatias anteriores), modo escuro — **0 erros de console**.
- Validação de negócio testada explicitamente: categoria "Outro" bloqueia salvamento sem descrição; demais categorias bloqueiam sem tipo selecionado.
- Auditoria de histórico testada: criação, mudança de gravidade e mudança de status geram entradas próprias e distintas.
- Todas as 9 integrações testadas individualmente com dados reais inseridos via console (não apenas leitura de código) — badge no cabeçalho do cliente, emoji na Carteira e na Busca Global, evento na Timeline, detector no Feed, KPIs e gráficos em ambos os Dashboards, insight automático gerado, revisão vencida na Agenda.
- Zip final empacotado e testado a partir de uma extração limpa, simulando o uso real (ver seção de testes do Relatório Final da Sprint).

### Limitações conhecidas
- **Sem módulo de Oportunidades CS** — ver acima.
- **`RiscoService` não guarda um timestamp dedicado de "resolvidoEm"** — o cálculo de tempo médio de resolução usa `criadoEm` como aproximação (decisão de modelagem para não duplicar timestamps já cobertos pelo histórico de auditoria). Isso significa que o "tempo médio de resolução" reflete o tempo desde a criação até *agora* para sinais já resolvidos, não o tempo exato até a resolução — uma aproximação razoável, mas não matematicamente exata.
- **A ordenação por severidade dentro do Feed Inteligente foi ajustada nesta sprint** (antes ordenava só por tipo de evento + data; agora considera também a severidade real) para que sinais de risco de gravidades diferentes não fiquem embaralhados — isso é uma pequena melhoria de comportamento do Feed já existente, não restrita a sinais de risco, mas motivada por esta sprint.

---

## [v0.6.0] — Nova funcionalidade: "Meu Dia" (tela inicial + Feed Inteligente)

**Tipo:** Funcionalidade nova + novo serviço de domínio (`FeedService`)

### Contexto
"Meu Dia" passa a ser a nova tela inicial do Farol: em vez de abrir direto num dashboard de números, o usuário vê um resumo do que precisa saber e fazer hoje, e um feed do que mudou na carteira desde o último acesso. "Minha Carteira" foi mantida intacta, sem nenhuma alteração, e continua acessível pelo menu.

### Adicionado
- **`js/feed-service.js`** — novo módulo `FeedService`, concentrando toda a inteligência de detecção, agrupamento, deduplicação e priorização de eventos. Expõe `gerarResumoDoDia(usuario)` e `gerarFeed(usuario, opts)`; as telas apenas consomem o que o Service devolve.
  - **10 detectores de evento**, cada um uma função independente e substituível: farol alterado, Health Score alterado, cliente sem contato, cliente sem visita, SACs (novo/crítico/encerrado), planos (criado/vencido), visitas (nova/agendada hoje), cliente crítico, estratégico sem plano de ação, cadastro/responsável alterado, e importação realizada.
  - **Arquitetura extensível por categoria**: adicionar um novo tipo de evento (e.g. quando o módulo de Oportunidades CS existir) exige apenas escrever uma função detectora nova e adicioná-la à lista `DETECTORES` — nenhuma outra parte do Service ou das telas precisa mudar. Documentado em comentário no topo do arquivo.
  - **Agrupamento e deduplicação**: eventos do mesmo tipo para o mesmo cliente são agrupados numa única entrada (com contador de ocorrências), evitando repetição.
  - **Priorização configurável** (`PRIORIDADE_POR_TIPO`): cliente crítico > farol piorou > SAC crítico > sem contato > sem visita > plano vencido > estratégico sem plano > demais eventos informativos.
  - **Limite de 30 itens no feed**, para não virar histórico infinito — eventos excedentes são contabilizados e exibidos como "+N eventos não exibidos".
  - **Ações rápidas por tipo de evento** (`acoesRapidasDoEvento`): cada card do feed sabe quais ações fazem sentido (abrir cliente, registrar visita, criar plano, registrar anotação) sem a tela precisar de uma tabela de decisão própria.
- **`DataService`/`Storage`**: novos métodos `getUltimoAcessoFeed()`/`registrarAcessoFeed()`, que guardam o timestamp da última vez que o usuário abriu "Meu Dia" — é a base para calcular "o que mudou desde então".
- **Nova tela "Meu Dia"** (`Dashboard.renderMeuDia`), com saudação dinâmica por horário (Bom dia/Boa tarde/Boa noite), card de resumo do dia e feed de eventos com ações rápidas.
- **Nova rota `meu-dia`**, registrada como tela inicial do sistema (sidebar, roteador e `App.init()`). `minha-carteira` permanece como rota separada, sem alteração.

### Decisões de escopo (alinhadas antes da implementação)
- **"Follow-ups pendentes" e "Oportunidades CS" foram removidos do resumo do dia nesta entrega.** Esses conceitos não existem no modelo de dados atual (só Visita, SAC, Plano, Anotação) — implementá-los exigiria criar modelos de dados novos, fora do escopo pedido. Registrado no ROADMAP como dependência para a v0.9.0 (Oportunidades CS).
- **"Meu Dia" não substitui "Minha Carteira"** — as duas coexistem. "Meu Dia" é a nova tela inicial; "Minha Carteira" continua no menu, idêntica a antes.

### Corrigido durante a implementação
- **Bug de lógica no detector de "sem visita"**: um cliente que nunca teve nenhuma visita registrada (`Insights.diasSemVisita` retorna `null` nesse caso) estava sendo tratado como "não relevante" para o feed — quando na verdade é o caso mais relevante de todos (mais crítico que "há muito tempo sem visita"). Corrigido para gerar um evento próprio ("nunca teve visita registrada"), exceto para clientes com modelo de atendimento Tech Touch, que não dependem de visita presencial por natureza.

### Validado
- Bateria de regressão completa (16 rotas, incluindo a nova `meu-dia`; 9 abas do perfil do cliente; CRUD de visita): 0 erros de console.
- Detector de farol alterado testado com mudança controlada (Verde → Vermelho, snapshot real), confirmando texto, severidade e detalhe corretos.
- Detectores de SAC crítico, plano vencido e plano criado testados com dados reais inseridos na base, confirmando geração correta de eventos.
- Botões "Ver agenda" e "Minha Carteira" na tela Meu Dia testados e funcionando.
- Ações rápidas do feed ("Abrir cliente") testadas, navegando corretamente para o cliente.
- Modo escuro validado na nova tela.

### Limitações conhecidas
- **Mudança de responsável que retira um cliente da carteira do usuário não gera evento visível para esse usuário.** Como o feed é filtrado pela carteira atual (responsável ou gerente = usuário logado), se um cliente deixa de pertencer à carteira do usuário no mesmo instante em que o evento seria gerado, o detector nunca chega a analisá-lo (o cliente já não está na lista filtrada). Isso é uma consequência coerente da regra "mostrar apenas a carteira do usuário logado", não um defeito de implementação — mas vale ter em mente ao avaliar por que uma mudança de responsável pode não aparecer no feed de quem perdeu o cliente.
- **Eventos de farol e Health Score usam o timestamp do último acesso como data do evento**, não a data exata da mudança — porque essas mudanças vêm de snapshots mensais (sem timestamp granular de quando exatamente mudaram), diferente de visitas/SACs/planos, que têm `criadoEm` preciso.
- O Feed considera apenas o mês atual para mudanças de farol/Health Score — mudanças de meses anteriores não reaparecem a cada acesso (comportamento intencional, para não repetir eventos antigos indefinidamente).

---

## [v0.5.0 Preview] — Sprint de polimento: primeira versão candidata para demonstração interna

**Tipo:** Refinamento de qualidade, consistência visual e experiência de uso (sem novas funcionalidades, sem alteração de regras de negócio, sem alteração de arquitetura)

### Contexto
Esta sprint marca a primeira versão do projeto preparada para demonstração interna e testes reais pela equipe de Customer Success. O produto foi rebatizado de "CS Lyceum" para **Farol**, com subtítulo "Central de Gestão Customer Success".

### Adicionado
- **Identidade visual "Farol"**: nome, subtítulo e ícone de marca atualizados na barra lateral; versão "v0.5.0 Preview" exibida discretamente no rodapé da barra lateral.
- **Nova aba "Sobre"** em Configurações, com identidade do produto, versão, contagem de clientes na base e descrição do propósito do sistema.
- **`Utils.segmentoLabel()`**: função de tradução de exibição para o valor de segmento "Revelante" (grafia original da planilha-fonte), mostrado como "Relevante" em toda a interface. O dado armazenado internamente permanece inalterado — apenas a camada de apresentação foi ajustada, preservando a integridade dos dados originais.
- **`RELEASE_NOTES_v0.5.0.md`, `CHECKLIST_TESTES_v0.5.0.md`, `MANUAL_RAPIDO_v0.5.0.md`**: documentação de suporte à primeira demonstração interna.

### Corrigido
- **Bug visual sistemático em todos os componentes de abas do sistema** (`.tab-btn`): o CSS definia apenas `border-bottom`, deixando o navegador aplicar sua borda nativa de `<button>` nos outros três lados, criando uma caixa cinza indesejada. Afetava Configurações, Agenda e a Página do Cliente (todas as telas com navegação por abas). Corrigido com `border: none` + reset de `appearance`.
- **Ícone quebrado na barra lateral** (seção "Relatórios"): o ícone `fa-file-chart-column` não existe na versão vendorizada do Font Awesome. Trocado por `fa-chart-column`. Auditados sistematicamente todos os 73 ícones usados no sistema contra os 2468 disponíveis na biblioteca vendorizada — confirmado que este era o único ausente.
- **Estados vazios inconsistentes** nas telas globais de Visitas, Plano de Ação e SACs: o cabeçalho de colunas da tabela permanecia visível mesmo sem nenhum registro, deixando uma tabela "vazia por dentro" com título de colunas boiando sem dados. Corrigido para mostrar apenas o card de estado vazio quando não há registros, sem alterar o comportamento quando há dados (a tabela completa continua aparecendo normalmente).
- **Redundância de texto nos cards de Insights**: o nome do cliente aparecia duas vezes (embutido no texto do insight e repetido no rodapé do card). Removida a repetição; adicionado um ícone de seta para reforçar visualmente que o card é clicável.
- **Input de arquivo nativo em inglês** ("Choose File / No file chosen") nas telas de Importação e Restaurar Backup: substituído por um componente estilizado com botão "Escolher arquivo" e texto de estado em português, consistente com os demais campos do sistema.
- **Nome dos arquivos de backup exportado** atualizado de `backup_cs_lyceum_*.json` para `backup_farol_*.json`, refletindo a nova identidade do produto.

### Não alterado (garantia de compatibilidade)
- Nenhuma regra de negócio, cálculo de Health Score, lógica de matching de importação ou arquitetura de Services foi alterada nesta sprint.
- A referência ao nome do arquivo original importado (`"CS Lyceum – Base Estratégica da Carteira"`) foi **preservada intencionalmente** dentro do histórico de auditoria de cada cliente — é um registro factual de proveniência do dado, não um elemento de branding, e alterá-lo romperia a fidelidade do histórico.

### Validado
- Bateria de regressão completa (15 rotas, 9 abas do perfil do cliente, 6 abas de Configurações, CRUD de visita, modo escuro, busca global, modal de análise): 0 erros de console.
- Fluxo completo de importação testado com o novo input estilizado (upload real, preview, processamento, resumo).
- Fluxo completo de backup/restore testado com o novo input estilizado.
- Confirmado que o dado real de segmento no modelo continua `"Revelante"` após a tradução de exibição (nenhuma regra de negócio ou filtro foi afetado).
- Confirmado visualmente que os 3 estados vazios corrigidos continuam funcionando corretamente tanto vazios quanto com dados (sem regressão).

---

## [Não versionado] — Correção crítica: duplicação de clientes na importação

**Tipo:** Correção de bug crítico + novo serviço de domínio (`MatchingService`, `AliasService`)

### Contexto
Bug de duplicação de clientes na importação (nomes com acento, truncados ou abreviados gerando clientes duplicados) corrigido antes do versionamento formal do produto.

### Adicionado
- **`js/matching-service.js` (`MatchingService`)**: matching em 3 etapas (alias exato → nome normalizado sem acento → fuzzy com Levenshtein e bônus de prefixo), com zona cinzenta que gera conflito para revisão manual em vez de decidir por adivinhação. Limiares: `LIMIAR_MINIMO = 0.55`, `LIMIAR_AUTOMATICO = 0.84`.
- **`js/alias-service.js` (`AliasService`)**: memoriza vínculos manuais entre nome de origem e cliente, para que a mesma dúvida nunca precise ser resolvida de novo.
- **Tela de resolução de conflitos lado a lado**, integrada ao fluxo de importação.
- **Resumo pós-importação** com 5 métricas (atualizados, novos, conflitos encontrados, resolvidos automaticamente, pendentes).
- **Aba "Aliases de Clientes" em Configurações**, para cadastro proativo (essencial para casos de sigla, que o fuzzy matching não resolve).

### Validado
- Bateria de regressão completa cobrindo os casos reais do bug original (Beneficência Portuguesa com acento, CPV truncado, Cesar truncado): 67 → 67 clientes, sem duplicação.

---

## [Não versionado] — Fatia 3 de arquitetura: DocumentoService + ConfiguracoesService

**Tipo:** Refatoração arquitetural (sem alteração de comportamento, layout ou UX)

### Adicionado
- **`js/documento-service.js` (`DocumentoService`)** — fechando a organização de todas as sub-coleções do cliente (Visita, SAC, Plano, Anotação, Documento) em Services próprios.
- **`js/configuracoes-service.js` (`ConfiguracoesService`)** — cobrindo Configurações (pesos do Health Score, domínios), Meta (histórico de importações) e Filtros Favoritos.
- **`DataService` estendido** com métodos de Config/Meta/Filtros — esses dados já existiam dentro do seu modelo interno desde a Fatia 1 (config/meta) ou foram unificados nesta fatia (filtros favoritos, antes numa chave de `localStorage` separada, migrados automaticamente).

### Validado
- **`Storage` não acessa `localStorage` em nenhum ponto a partir desta fatia** — é 100% fachada de compatibilidade.
- Nenhuma das 13 telas foi alterada.

---

## [Não versionado] — Fatia 2 de arquitetura: Services de sub-coleções

**Tipo:** Refatoração arquitetural (sem alteração de comportamento, layout ou UX)

### Adicionado
- **`VisitaService`, `SacService`, `PlanoService`, `AnotacaoService`** criados, cada um consumindo exclusivamente o `DataService`.
- **`Storage`** passou a delegar `addVisita`/`addSac`/`addPlano`/`addComentarioPlano`/`addAnotacao` (e demais funções dessas quatro entidades) para os Services correspondentes, preservando nomes e assinaturas.

### Decisões arquiteturais desta fatia
- **Padrão replicado da Fatia 1**: cada Service novo segue a mesma forma do `ClienteService` — função `usuarioAtual()` local que lê `Storage.getConfig().usuarioAtual` (única dependência de fora do `DataService`, e é leitura, não gravação).
- **`addComentarioPlano` retorna o plano inteiro, não o comentário** — mesmo comportamento de antes da refatoração (via `DataService.updateSubItem`, que sempre retorna o item pai atualizado). Preservado intencionalmente para não alterar o que as telas esperam receber.
- **Anotações não geram histórico próprio** — confirmado que esse já era o comportamento antes desta fatia (a criação da anotação em si já é o rastro); não foi uma omissão da extração, é fidelidade ao comportamento original.

### Validado
- Documento (sem Service ainda) continua funcionando sem regressão.
- Botão "✨ Analisar Cliente" → "Criar plano com estas ações" (que usa `Storage.addPlano` indiretamente) continua funcionando.
- Persistência após reload do navegador.
- Reset para dados originais da planilha (67 clientes restaurados).

---

## [Não versionado] — Fatia 1 da refatoração de arquitetura: DataService + ClienteService

**Tipo:** Refatoração arquitetural (sem alteração de comportamento, layout ou UX)

### Adicionado
- **`js/data-service.js`** — novo módulo `DataService`, ponto único de leitura/gravação de dados de cliente (cadastro, snapshots mensais, histórico de auditoria e sub-coleções: visitas, SACs, planos, anotações, documentos). Hoje implementado com `localStorage`, mas com API já desenhada para ser trocada por uma API REST no futuro sem alterar nenhuma tela.
- **`js/cliente-service.js`** — novo módulo `ClienteService`, camada de regras de negócio de cliente (cálculo de valor anual, decisão de quando registrar auditoria, etc.), consumindo exclusivamente o `DataService`.

### Alterado
- **`js/storage.js`** — deixou de acessar `localStorage` diretamente para tudo relacionado a cliente (cadastro, snapshots, histórico, visitas, SACs, planos, anotações, documentos). Passou a delegar essas operações para `ClienteService`/`DataService`, mantendo os mesmos nomes de função públicos (`getClientes`, `getClienteById`, `updateCadastro`, `addVisita`, etc.) para que os demais 13 módulos de tela continuem funcionando sem qualquer alteração. Config, meta (histórico de importações) e filtros favoritos continuam sendo servidos diretamente por este módulo — fora do escopo desta fatia.
- **`index.html`** — `js/data-service.js` e `js/cliente-service.js` adicionados à ordem de carregamento, antes de `js/storage.js` (que agora depende deles).

### Não alterado (garantia de compatibilidade)
- Nenhuma tela (`dashboard.js`, `clientes.js`, `visitas.js`, `sacs.js`, `planos.js`, `timeline.js`, `agenda.js`, `farol.js`, `health-ui.js`, `insights-ui.js`, `relatorios.js`, `importador.js`, `configuracoes.js`, `health.js`, `insights.js`, `app.js`) foi modificada nesta fatia.
- Modelo de dados, layout, textos e fluxos de uso permanecem idênticos.

### Validado
- Bateria de regressão completa (15 rotas, 9 abas do perfil do cliente, busca global, modo escuro): 0 erros de console.
- Criação e edição de cliente com auditoria automática (histórico registrando corretamente via `ClienteService`).
- Fluxos de Visita/SAC/Plano/Anotação via lista global e via página do cliente.
- Importação de planilha (criação de cliente novo + atualização de cliente existente + novo snapshot mensal).
- Persistência após reload do navegador.
- Backup (exportação) e reset para dados originais da planilha.

---

## [Não versionado] — Correção de bugs (auditoria pré-refatoração)

**Tipo:** Correção de bugs — base estabilizada antes de iniciar a introdução de Services

### Corrigido
- **Crítico — Modal dentro de modal quebrava silenciosamente.** `Modal.open()` chamava `close()` de forma incondicional; se o `onConfirm` de um modal abria outro modal (fluxo "Nova visita/SAC/Plano" a partir das telas globais), o `close()` executado ao final apagava o modal recém-aberto sem nenhum erro visível. Corrigido com um token de instância: `close()` só age se ainda for a instância vigente. *(`js/modal.js`)*
- **Alto — Lista global de Visitas/SACs/Planos não atualizava após criar um registro.** O `onConfirm` só sabia recarregar a página do cliente (`#tab-content`); ao criar a partir da lista global, os dados eram salvos mas a tela ficava desatualizada. Agora o `onConfirm` detecta corretamente em qual tela está e recarrega a que for pertinente. *(`js/visitas.js`, `js/sacs.js`, `js/planos.js`)*
- **Alto — Reimportação de planilha não atualizava cadastro de clientes já existentes.** Só clientes novos recebiam valor mensal/gerente/responsável/segmento/modelo de atendimento da planilha; um cliente já cadastrado nunca tinha esses campos atualizados numa reimportação, mesmo com valores revisados na fonte. *(`js/importador.js`)*
- **Alto — Leitura de `.xlsx` via API depreciada do SheetJS.** Trocado `readAsBinaryString` + `type:'binary'` por `readAsArrayBuffer` + `type:'array'` (API atual), eliminando risco de corrupção de acentuação em nomes de clientes e descrições. *(`js/importador.js`)*
- **Médio — Slider "undefined" na tela de Configurações.** O peso `tempoSemInteracao` existia em `pesosHealthScore` mas não tinha label correspondente nem era usado em `Health.calcular()`. Removido o peso morto e adicionada migração que limpa a chave órfã em bancos já salvos. *(`js/storage.js`, `js/configuracoes.js`)*
- **Médio — Detecção de coluna "Cliente" na importação podia casar com "Código do Cliente".** A busca de coluna agora prioriza igualdade exata do nome da coluna antes de aceitar correspondência por substring. *(`js/importador.js`)*
- **Baixo — Mutação direta do objeto de metadados por fora do Storage.** O módulo de importação alterava `meta.historicoImportacoes` diretamente; criada a função `registrarImportacao()` para encapsular essa escrita. *(`js/storage.js`, `js/importador.js`)*

### Investigado e descartado (falso positivo)
- Suspeita de acúmulo de texto duplicado no gráfico "Saúde geral da carteira" do Dashboard Executivo, a cada revisita à tela. Investigado via testes estruturais no DOM (contagem de elementos por seletor, não por texto) — confirmado que não há duplicação real; o teste inicial que sugeriu o bug usava um seletor `:has-text()` que contava elementos ancestrais sobrepostos.

---

## [Inicial] — Primeira versão funcional

- ERP de Customer Success completo, construído a partir da planilha "CS Lyceum – Base Estratégica da Carteira" (67 clientes, 3 meses de histórico: junho a agosto/2026).
- Módulos: Minha Carteira, Dashboard, Dashboard Executivo, Visão da Carteira, Página do Cliente (9 abas), Health Score, Insights automáticos, Farol da Carteira, Timeline, Agenda, Relatórios, Importação, Configurações.
- Motor de Health Score por componentes com lógica de gravidade (não linear).
- Motor de Insights por regras determinísticas, incluindo botão "✨ Analisar Cliente".
- 100% local — sem backend, sem servidor, bibliotecas (Chart.js, SheetJS, PapaParse, Font Awesome) vendorizadas para funcionar offline.
- Persistência via `localStorage`, modo claro/escuro, exportação Excel/CSV/PDF.
