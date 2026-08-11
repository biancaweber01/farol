# Diagnóstico Visual Estrutural + Plano de Refinamento 2.0

**Status: 🔲 AGUARDANDO APROVAÇÃO — nenhuma alteração de código foi feita para produzir este documento. Nenhuma sugestão aqui foi implementada.**

---

## Por que as três etapas anteriores não resolveram

As v0.9.4/v0.9.5/v0.9.6 corrigiram *elementos individuais* — a cor certa numa variável, uma sombra aqui, uma borda ali. O que nenhuma delas atacou é a **composição estrutural** da tela: como o espaço é dividido, onde a cor vive, o que tem peso e o que não tem. Um produto pode ter todas as variáveis corretas e ainda parecer genérico, porque a genericidade não está nas cores — está no fato de que **95% de cada tela é uma área branca neutra, e a única cor de marca visível fica confinada a uma sidebar escura no canto esquerdo**. Isso é literalmente a estrutura de qualquer admin template gratuito (AdminLTE, CoreUI, Tabler) — sidebar escura + conteúdo branco monótono é o padrão mais commodity que existe, e é isso que continua sobrevivendo apesar de três sprints de ajuste de detalhe.

## 1. O que ainda faz o Farol parecer um template genérico de dashboard

Confirmado revisitando a aplicação renderizada (não a documentação de nenhuma sprint anterior):

- **A área de conteúdo (à direita da sidebar) é 100% neutra** — fundo `#F8FAFC`, cards brancos, topbar branca. Numa tela de 1600px, a cor de marca (o azul `#052C65`) aparece só na sidebar (240px) e em bordas finas de 2px nos KPIs hero. É menos de 15% da área visual total.
- **Cards de KPI idênticos entre si**, diferenciados só por um ícone pequeno colorido no canto — a mesma "caixa branca com borda cinza" repetida 18 vezes no Dashboard.
- **A borda superior do KPI "hero"** (2px, azul) é sutil a ponto de ser invisível a uma distância normal de leitura — a hierarquia que devia ser óbvia não é.
- **Tabela da Carteira**: estrutura de planilha pura — cabeçalho cinza, linhas brancas/zebradas, texto preto. Poderia ser qualquer sistema de gestão de 2015.
- **Nenhum elemento tipográfico tem peso de marca** — os títulos (`<h1>`, `.card-title`) usam o mesmo preto/cinza-escuro (`--text`) que qualquer outro texto, só variando tamanho. Não há uma única palavra na tela pintada com a cor da marca, exceto links.

## 2. Onde a identidade Lyceum aparece de forma insuficiente

- **A logo existe, mas está isolada** — vive só no topo da sidebar, num cartão branco de 26px de altura. É a *única* aparição do amarelo institucional em toda a tela, e mesmo essa aparição é dentro do logo (imagem), não como elemento de design.
- **O azul institucional (`--primary`) só aparece em**: item de menu ativo, botões primários, ícones pequenos de KPI, links. Em nenhum lugar ele governa uma área grande o suficiente para ser lido como "a cor deste produto".
- **O amarelo institucional (`--marca-destaque`) aparece em exatamente um lugar**: uma barra de 3px dentro do item de menu ativo. Isso é, na prática, invisível — die diagnóstico anterior já classificou isso como "acento discreto", mas discreto demais deixou de significar "sutil" e passou a significar "ausente".
- **Resultado**: se alguém tirasse a logo da sidebar, nada mais na tela diria "Lyceum". A identidade não foi *traduzida* para a interface — foi *anexada* a ela.

## 3. Como transformar identidade em linguagem visual consistente (não só cor)

Isso exige decisões de **composição**, não de paleta:

- **Dar à cor primária uma área de domínio real**, não só bordas e ícones. Isso pode significar: uma topbar com fundo escuro/de marca (em vez de branca), ou uma faixa de cabeçalho de página com tratamento diferenciado, ou blocos de destaque com fundo sólido em vez de branco+borda.
- **Tipografia como veículo de identidade**: títulos de página (`h1`) e títulos de card ganharem a cor da marca (não preto), criando uma assinatura visual repetida em toda a aplicação — hoje o preto domina 100% do texto.
- **Um elemento gráfico de assinatura**, discreto e reutilizável — não um novo ícone por seção, mas algo como uma régua de cor consistente que apareça no mesmo lugar em todo cabeçalho de card/página, criando familiaridade visual repetida (diferente de "uma borda colorida aqui, um ícone lá", que são decisões isoladas, não um sistema).
- **O amarelo precisa de um papel real, não decorativo residual** — hoje ele existe "porque tem que existir", não porque tem uma função visual. Precisa aparecer em pontos de destaque genuíno (não em status), com área suficiente para ser notado sem competir com as cores de status.

## 4. Elementos que precisam mudar para a diferença ser perceptível imediatamente

Em ordem de impacto visual (o que o olho registra primeiro ao abrir a tela):

1. **Topbar** — hoje branca e quase ausente; é o elemento mais repetido (aparece em toda tela) e o de menor esforço para ter impacto máximo.
2. **Cabeçalho de página** (`.page-header`, "Dashboard", "Meu Dia", etc.) — hoje é só um `<h1>` preto; é o primeiro texto que o olho lê em cada tela.
3. **KPI hero** — precisa parar de ser "borda fina" e passar a ser genuinamente destacado (fundo, não só borda).
4. **Cabeçalho do cliente** (avatar + nome + badges) — é o "cartão de visita" de cada cliente, hoje visualmente idêntico a qualquer outro card branco.
5. **Sidebar** — já tem cor, mas pode ganhar mais textura de identidade (não só fundo escuro liso).

## 5. Como melhorar cada componente pedido (sem inventar exagero)

| Componente | Estado atual | Direção de melhoria |
|---|---|---|
| **Sidebar** | Fundo escuro liso, funcional | Manter escura (já correta), mas o item ativo e a marca podem ganhar mais peso de composição, não mais cor |
| **Topbar** | Branca, quase ausente | Tratamento diferenciado (fundo de marca ou faixa de destaque), transformando-a em elemento de identidade, não em barra utilitária esquecida |
| **Fundo da aplicação** | Cinza muito claro uniforme (`--bg`) | Pode ganhar uma referência sutil de marca (não gradiente chamativo — ex: uma textura ou tom levíssimo derivado do azul, quase imperceptível como cor isolada mas perceptível como "clima" geral) |
| **Cards** | Brancos, borda cinza, indistintos entre si | Cabeçalho de card com tratamento tipográfico de marca (cor, não só peso), para cada card ter uma "assinatura" sem precisar de sombra/borda mais forte |
| **KPIs** | 18 caixas idênticas | Hero real (fundo, não borda) para os 4 principais; os demais mantêm neutralidade, mas com agrupamento visual mais claro entre os 3 blocos hoje separados só por um `<div class="card-title">` solto |
| **Botões** | Já corretos na cor (`--primary`), mas peso genérico | Manter — botões já cumprem seu papel funcional; não é aqui que a genericidade vive |
| **Títulos** | Pretos, sem hierarquia de cor | Títulos de página com a cor da marca — mudança pequena, impacto grande, repetida em toda a aplicação |
| **Tabelas** | Estrutura de planilha pura | Cabeçalho pode incorporar tom de marca (não preto/cinza) — pequena mudança, mas rompe a sensação de "Excel na web" |
| **Badges** | Já corretos e não devem mudar (cores de status) | Nenhuma alteração — este é território de dado de negócio, não de marca |
| **Página do Cliente** | Cabeçalho (avatar+nome+badges) visualmente igual a qualquer card | Cabeçalho do cliente merece tratamento distinto — é a tela mais visitada do produto |
| **Central de Informações** | Já com bom contraste desde a v0.9.6 | Manter — funciona bem, não precisa de nova rodada |
| **Dashboard** | 18 KPIs uniformes + gráficos | Agrupamento visual real entre os 3 blocos (visão geral / alertas operacionais / sinais de risco), não apenas um título solto |
| **Meu Dia** | Coluna única de cards de feed idênticos | O card de resumo ("Hoje você possui") pode ganhar tratamento de destaque (é literalmente o resumo executivo do dia); os cards de feed abaixo são conteúdo operacional e devem continuar neutros — o problema aqui é o card de resumo não se diferenciar deles |

## 6. Composição logo Lyceum + Farol

Confirmado: continua parecendo um elemento colocado acima do outro, não uma composição desenhada como uma coisa só — a v0.9.6 ajustou espaçamento e adicionou um separador, mas isso foi um ajuste de posição, não de composição. Para virar uma lockup de marca de verdade, os dois elementos (logo + texto) precisam compartilhar uma referência visual comum — por exemplo, uma linha ou bloco que una os dois visualmente (não apenas proximidade e espaçamento), ou um tratamento de fundo que abrace ambos como uma unidade, em vez de "imagem" + "texto" lado a lado/empilhados.

## 7. Onde o trabalho deve se concentrar (conforme pedido — não sombra/borda/raio)

Hierarquia, proporção, espaçamento, tipografia, peso visual, composição, uso intencional de cor, agrupamento, identidade — exatamente os pontos das seções 3-6 acima. Nenhuma proposta desta seção envolve aumentar sombra, engrossar borda ou arredondar mais — envolvem **onde a cor vive**, **o que tem peso tipográfico**, e **como os blocos se agrupam**.

## 8. Referência de tom (confirmação, não mudança de direção)
SaaS B2B, profissional, institucional, moderno, elegante, limpo, confiável, marcante sem ser chamativo — mantido como critério de aceite de cada proposta abaixo. Nenhuma delas envolve gradiente, glassmorphism, animação ou cor fora da paleta já aprovada.

## 9. Comparação conceitual

| | Farol atual | Farol que estamos construindo |
|---|---|---|
| Cor de marca | Confinada à sidebar (15% da tela) | Presente em pontos estratégicos de toda a tela (topbar, títulos, KPI hero, cabeçalho de cliente) |
| Amarelo institucional | Só dentro da logo + 3px invisíveis | Papel visual real em pelo menos 1-2 pontos de destaque genuíno por tela |
| Hierarquia de KPI | Borda fina imperceptível | Destaque real e imediato dos indicadores principais |
| Tipografia | Preto uniforme em todo texto | Títulos com cor de marca, criando assinatura repetida |
| Cabeçalho do cliente | Card branco igual a qualquer outro | Tratamento distinto, reconhecível como "a tela mais importante" |
| Sensação geral | Admin template com logo aplicada | Produto com identidade visual própria, reconhecível mesmo sem a logo visível |

## 10. Plano de Refinamento Visual 2.0 — priorizado

### P0 — mudanças que realmente alteram a percepção visual
1. **Topbar com tratamento de marca** (fundo escuro ou faixa de destaque, não branco neutro) — maior impacto por menor esforço, presente em toda tela.
2. **Títulos de página (`h1`) com cor de marca** — mudança pequena, repetida, de alto impacto cumulativo.
3. **KPI hero real**: fundo diferenciado (não apenas borda de 2px) para os indicadores principais já identificados nas sprints anteriores.
4. **Cabeçalho da Página do Cliente redesenhado** com tratamento visual distinto — é a tela mais usada do produto.
5. **Lockup logo+Farol redesenhado como composição única** (não apenas espaçamento — uma referência visual que una os dois elementos).

### P1 — melhorias importantes
6. **Agrupamento visual real dos 3 blocos de KPI do Dashboard** (visão geral / alertas / sinais de risco) — títulos de seção com tratamento mais forte que hoje.
7. **Cabeçalho de tabela com tom de marca** (não preto/cinza neutro).
8. **Cabeçalho de `.card`/`.info-card`** com pequeno elemento tipográfico de identidade (cor no título do card).
9. **Card de resumo de "Meu Dia"** ("Hoje você possui") com destaque visual sobre os cards de feed abaixo.

### P2 — detalhes de acabamento
10. Fundo geral da aplicação com referência sutilíssima de marca (tom, não cor chapada).
11. Revisão fina de espaçamento entre blocos, após as mudanças estruturais acima estarem no lugar (faz mais sentido ajustar espaçamento depois que a composição mudar, não antes).

---

Aguardo aprovação desta nova direção — em particular os 5 itens de P0 — antes de qualquer implementação.
