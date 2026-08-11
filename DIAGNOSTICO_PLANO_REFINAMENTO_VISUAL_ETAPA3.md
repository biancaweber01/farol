# Diagnóstico Visual Crítico + Plano de Refinamento — Farol como Produto SaaS

**Status: ✅ APROVADO E IMPLEMENTADO — ver `CHANGELOG.md` e `RELATORIO_FINAL_SPRINT_v0.9.6.md` para o registro completo, incluindo uma divergência real encontrada durante a implementação (seção 3.5 do plano não foi necessária — ver nota abaixo).**

> **Nota de implementação (seção 3.5 — cards de feed por severidade)**: o plano previa alterar a cor da borda esquerda dos cards de feed para refletir a severidade real do evento. Ao investigar o código antes de implementar, confirmou-se que essa hierarquia **já existia** (`severity-alta`, `severity-media`, `severity-positiva`, já mapeadas para vermelho/amarelo/verde respectivamente). O que a avaliação visual original percebeu como "sempre amarelo" era um artefato da base de dados de teste (todos os eventos tinham a mesma severidade), não uma ausência de implementação. Nenhuma alteração foi feita neste ponto, para evitar retrabalho sobre algo que já funcionava corretamente.

---

## 0. Como esta avaliação foi feita

As duas etapas anteriores (v0.9.4, v0.9.5) foram validadas por **variável correta e teste automatizado** — a cor certa na variável certa, sem regressão. Isso é necessário, mas não é suficiente: uma variável correta não garante que a composição visual resultante pareça um produto pronto. Para esta etapa, revisitei a aplicação renderizada em alta resolução (2x, como uma captura de tela de verdade seria vista), tela por tela, com o olhar de "eu mostraria isso para alguém de fora agora?" — não "o teste passou?". Os achados abaixo são sobre **composição, contraste, hierarquia e peso visual**, não sobre valores de cor (que já estão corretos desde a v0.9.4/v0.9.5 e não são o problema aqui).

## 1. Achados — o que hoje faz o Farol parecer "código funcional" em vez de "produto"

### 1.1 A topbar é visualmente ausente
`background: var(--bg-elevated)` (branco) sobre um corpo de página `var(--bg)` (cinza muito claro) — a única separação é uma borda de 1px. O resultado: a barra superior, que deveria ser um elemento de ancoragem do produto (onde vive a busca, notificações, avatar), quase desaparece. Em qualquer produto SaaS maduro, a topbar tem presença — seja por sombra sutil, seja por diferença de peso mais clara.

### 1.2 Nenhuma hierarquia entre KPIs — tudo tem o mesmo peso
O Dashboard empilha 18 cards de KPI em sequência plana. "Total de Clientes" (67) tem exatamente a mesma apresentação visual que "Tempo médio de resolução" (que está vazio, "—"). Não existe nenhum sinal visual (tamanho, cor, posição) que diga ao olho "comece por aqui". Um dashboard executivo de produto maduro sempre tem 3-4 métricas hero em destaque, com o resto em segundo plano.

### 1.3 Os `info-card` da Central de Informações competem mal entre si
Fundo `var(--bg-subtle)` (cinza muito claro) dentro de um `.card` branco — a diferença é sutil demais para separar visualmente "isto é uma seção" de "isto é o conteúdo". Resultado: parecem "caixas de formulário", não seções de leitura. Além disso, o grid usa `auto-fit` sem controle de proporção — em telas largas, o 5º card ("Soluções Contratadas") fica espremido numa fração de coluna, claramente desproporcional aos outros.

### 1.4 Cabeçalho de tabela de baixo contraste
`table.data-table th` usa `--bg-subtle` + `--text-muted` — tecnicamente um cabeçalho, visualmente quase invisível a uma primeira olhada. Sem linhas zebradas em `tbody`, uma tabela de 67 linhas fica cansativa de escanear horizontalmente.

### 1.5 Cards de feed ("O que mudou") são monótonos e repetitivos
Cada card do feed tem exatamente a mesma estrutura, mesmo peso, mesma cor de borda esquerda (amarelo) independente da real urgência do item. Numa lista de 30+ itens, isso vira ruído visual — nada ajuda o olho a diferenciar "isso é urgente" de "isso é rotina".

### 1.6 A composição do logo + "Farol" não parece uma decisão de marca deliberada
O logo Lyceum (dentro do cartão branco) e o texto "Farol" abaixo têm alinhamentos e espaçamentos que não foram desenhados em conjunto — parecem dois elementos colocados um em cima do outro, não uma lockup de marca única. Faltam proporção e respiro coerentes entre os dois.

### 1.7 Sombra de card (`--shadow-sm`) imperceptível
A variável já é usada desde a v0.9.5, mas o valor (`0 1px 2px 0 rgb(15 23 42 / 0.05)`) é tão sutil que, na prática, não contribui para a percepção de profundidade a que se propunha.

## 2. O que NÃO é o problema (para não retrabalhar o que já está certo)
- As cores (`--primary`, `--marca-destaque`, cores de status) estão corretas e não precisam mudar.
- A estrutura de dados, navegação e responsividade (corrigidas na v0.9.5) continuam corretas.
- A tabela da Carteira, especificamente, já tem boa densidade — o ajuste ali é pontual (cabeçalho + zebra), não estrutural.

## 3. Plano de refinamento

### 3.1 Topbar com presença real
- `box-shadow` sutil (nova, mais perceptível que `--shadow-sm`) substituindo/complementando a borda — dá uma "flutuação" leve à barra sobre o conteúdo, sem exagero.

### 3.2 Hierarquia de KPIs no Dashboard e Dashboard Executivo
- As 4-5 métricas mais importantes de cada dashboard (definidas por posição atual na lista, sem reordenar dados) recebem uma variante visual "hero": levemente maiores, com o número em `--primary` em vez de `--text`, primeira linha da grade.
- Os KPIs secundários mantêm o padrão atual, mas em uma seção visualmente subordinada (título de agrupamento acima, ex: "Indicadores operacionais").

### 3.3 Cards e info-cards com contraste mais deliberado
- Novo tom para `--bg-subtle` (ligeiramente mais distinto de `--bg-elevated`) ou, alternativa mais segura, `.info-card` passa a usar borda mais visível + leve sombra própria, para se diferenciar como "sub-seção", não "campo de formulário".
- Grid da Central de Informações ajustado para não deixar nenhum card espremido — largura mínima maior por card, ou reorganização em proporções fixas (2-2-1) em vez de `auto-fit` livre.

### 3.4 Tabela: cabeçalho com mais peso + zebra
- `th` com contraste reforçado (fundo levemente mais escuro ou borda inferior mais forte).
- Linhas alternadas (`tbody tr:nth-child(even)`) com tom sutil de `--bg-subtle`, para facilitar a leitura horizontal em listas longas.

### 3.5 Cards de feed com hierarquia por severidade
- A cor da borda esquerda do card (hoje sempre amarela) passa a refletir a severidade real do evento (já existe esse dado — `severidade` — só não está sendo usado visualmente ali) — crítico em vermelho, atenção em amarelo, informativo em tom neutro.

### 3.6 Lockup de marca (logo + Farol) redesenhado como composição única
- Ajuste de proporção, alinhamento e espaçamento entre o cartão do logo e o texto "Farol"/subtítulo, para parecer uma decisão de design única, não dois elementos empilhados.

### 3.7 Sombras reforçadas onde já existem, sem inventar novas variáveis fora do padrão
- Reforço pontual do valor de `--shadow-sm` (mais visível, ainda sutil) — afeta `.card`/`.info-card`/topbar de uma só vez, sem precisar tocar em cada componente individualmente.

## 4. O que este plano não faz
- Não altera nenhuma cor de marca ou de status já fixada.
- Não altera modelo de dados, Services, regras de negócio ou navegação.
- Não introduz nenhuma dependência nova (sem bibliotecas de UI externas).
- Não é uma reescrita — são ajustes de peso visual, contraste e hierarquia sobre a base já construída.

## 5. Validação planejada
- Nova captura visual em alta resolução das mesmas 4 telas avaliadas neste diagnóstico, comparando antes/depois.
- Confirmação de que as cores de status e de marca permanecem exatas.
- Bateria de regressão completa + reteste dos 5 breakpoints de responsividade já validados na v0.9.5.

---

Aguardo aprovação deste diagnóstico e plano antes de qualquer implementação.
