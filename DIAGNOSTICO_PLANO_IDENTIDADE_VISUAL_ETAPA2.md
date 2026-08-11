# Diagnóstico e Plano — Identidade Visual (Etapa 2) + Responsividade

**Status: ✅ APROVADO E IMPLEMENTADO (com um ajuste de escopo na seção 2.7 — ícones só corrigidos por problema técnico, não por revisão estética) — ver `CHANGELOG.md` para o registro completo da implementação.**

---

## Parte 1 — Diagnóstico (por que a v0.9.4 pareceu incompleta)

A v0.9.4 alterou corretamente as variáveis `--primary`/`--marca-destaque` no `:root`, mas a auditoria desta etapa (lendo o CSS real, não a documentação) encontrou **pontos que nunca consomem essas variáveis** — é por isso que a mudança pareceu restrita a "algumas cores", mesmo com a variável central correta.

### 1.1 O elemento mais visível da marca continua com a cor antiga (achado crítico)
```css
.sidebar-brand .logo-mark {
  background: linear-gradient(135deg, #155EEF, #4C8DFF); /* cor antiga, hardcoded */
}
```
O quadradinho de ícone no topo da sidebar — a primeira coisa que qualquer pessoa vê ao abrir o Farol — nunca foi migrado para `var(--primary)`. Isso por si só explica boa parte da percepção de "nada mudou".

### 1.2 Gráficos (Chart.js) com a cor antiga hardcoded, em 3 arquivos
```
js/clientes.js:767   → Health Score (radar)         → #155EEF
js/clientes.js:774   → Evolução de Health Score      → #155EEF
js/dashboard.js:398  → Distribuição por Gerente       → #155EEF
js/dashboard.js:404  → Distribuição por Responsável   → #4C8DFF
js/dashboard.js:649  → Cloud x On Premise              → #155EEF
js/dashboard.js:656  → Distribuição de Soluções        → #155EEF
```
Todo gráfico do sistema — Dashboard, Dashboard Executivo, Página do Cliente — usa a cor antiga como string fixa, porque Chart.js não lê variáveis CSS automaticamente; precisa que o valor seja passado explicitamente em JS.

### 1.3 Nenhum `.card` tem sombra — achado estrutural, não de cor
`--shadow` e `--shadow-sm` (já definidas em `:root`) **nunca são usadas** em lugar nenhum do CSS. Só `--shadow-lg` é usada, e apenas em modal/drawer/toast. Isso significa que todo card de conteúdo (KPIs, Central de Informações, Resumo, listas) depende só de uma borda de 1px para se diferenciar do fundo — sem nenhuma profundidade. Isso contribui diretamente para a sensação de "componentes independentes" que o pedido menciona, e é uma causa estrutural, não uma questão de paleta.

### 1.4 Responsividade: só 2 media queries em todo o projeto
```css
@media (max-width: 1100px) { .grid-2, .grid-3 { grid-template-columns: 1fr; } }
@media (max-width: 900px)  { /* sidebar mobile, corrigida na v0.9.0 */ }
```
Testado visualmente nos breakpoints pedidos (375/390/768/1024/1440), com evidência real de 3 quebras confirmadas:

- **375px — "Meu Dia"**: o título "Boa tarde, Bianca" quebra em 3 linhas isoladas, e os botões "Ver agenda"/"Minha Carteira" competem por espaço ao lado, sem reorganização.
- **375px — Carteira**: os botões de exportação (CSV/Excel/Imprimir) no cabeçalho ultrapassam a largura da tela — "Imprimir" fica cortado na borda.
- **375px — Página do Cliente**: o mais severo. O botão "Editar cadastro" **sobrepõe visualmente** o nome do cliente. "Karen Cabral (Gerente)" quebra palavra por palavra de forma ilegível. O botão "Gerenciar soluções" é cortado na borda da tela.

Em 768px o problema mais grave (Meu Dia) já não ocorre — a quebra severa concentra-se abaixo de ~500-600px.

### 1.5 O que já está correto e não precisa de retrabalho
- `--primary`, `--marca-destaque`, `--verde`/`--amarelo`/`--vermelho`/`--critico`: corretos, consistentes, sem confusão entre marca e status (confirmado por teste na v0.9.4).
- Botões, inputs, badges, modais: já usam variáveis corretamente (não têm cor hardcoded) — o problema aqui não é ausência de sistema, é ausência de identidade *aplicada com intenção* (profundidade, hierarquia, peso visual).
- Menu mobile (abrir/fechar sidebar): funcional, corrigido na v0.9.0 — não precisa de nova correção, só de identidade visual aplicada a ele.

---

## Parte 2 — Plano de implementação

### 2.1 Logo Lyceum como asset local
- `assets/branding/lyceum-logo.webp` — já copiado do arquivo enviado (180×82px, fundo transparente, formato original preservado). Nenhuma URL externa.
- **Composição na sidebar** (substituindo `.logo-mark` — o quadradinho azul):
  ```
  [logo Lyceum, ~72px largura]
  Farol
  Central de Gestão Customer Success
  ```
  A proporção real do logo (2.2:1) permite uma largura de ~72-84px numa sidebar de 240px sem dominar o espaço — testado visualmente antes de finalizar. "Farol" continua sendo o elemento tipográfico principal (maior, peso 700); o logo Lyceum funciona como selo de origem acima, menor, sem subtítulo próprio ("Lyceum" já está escrito no logo, não precisa repetir em texto).
- **Mobile**: mesma composição, testada dentro do menu mobile já existente (que abre como overlay) — não é um componente novo, é o mesmo `.sidebar-brand` sendo exibido tanto em desktop quanto dentro do drawer mobile.
- **Tela "Sobre"** (Configurações): logo exibido em tamanho maior, junto ao texto institucional já existente.
- Nenhuma outra tela recebe o logo — evita repetição excessiva, conforme pedido.

### 2.2 Corrigir os 7 pontos de cor hardcoded (achados 1.1 e 1.2)
- `.sidebar-brand .logo-mark` — removido/substituído pelo logo real (2.1), não precisa mais de gradiente.
- Os 6 usos de `#155EEF`/`#4C8DFF` em `clientes.js`/`dashboard.js`: substituídos por leitura de `getComputedStyle` da variável `--primary` no momento de montar cada gráfico (padrão já usado em outros pontos do código para `textColor` em modo escuro — reaproveitando o mecanismo existente, não criando um novo).

### 2.3 Dar profundidade real aos cards (achado 1.3)
- `.card` passa a usar `var(--shadow-sm)` por padrão (sutil, não `--shadow-lg`, que é para elementos flutuantes) — mudança de uma linha, com efeito visual perceptível em toda a aplicação de uma vez, exatamente o espírito de "Design System" pedido (uma alteração central, não dezenas de componentes).
- `.info-card` (Central de Informações) recebe o mesmo tratamento.
- Reforço de hierarquia tipográfica em `.card-title` (peso/tamanho revisado) e nos cabeçalhos de página.

### 2.4 Topbar e navegação
- Leve reforço visual na topbar (a busca global ganha destaque de foco com `--primary`, já parcialmente correto — revisão de padding/altura para melhor proporção com o novo peso visual dos cards).
- Estado ativo/hover da sidebar revisado para incorporar `--marca-destaque` como acento discreto (ex: uma barra lateral fina no item ativo), não como preenchimento — mantendo a orientação explícita de "não confundir marca com status".

### 2.5 Responsividade — correções cirúrgicas nos 3 pontos confirmados (achado 1.4)
- **Cabeçalho de "Meu Dia"** (e páginas com o mesmo padrão header+ações): abaixo de ~600px, título e botões de ação passam a empilhar verticalmente em vez de disputar a mesma linha — novo media query.
- **Cabeçalho da Carteira**: botões de exportação recebem tratamento de agrupamento/quebra em telas estreitas (ex: ícone sem texto, ou menu compacto) para nunca ultrapassar a largura da tela.
- **Cabeçalho da Página do Cliente**: reestruturado em telas estreitas para nome e botões de ação não competirem pela mesma linha — resolve tanto a sobreposição quanto a quebra de texto ilegível.
- Novo media query intermediário (ex: 640px) complementando os 2 já existentes (900px, 1100px), para as transições ficarem mais graduais.

### 2.6 Tipografia
- Mantido o que a v0.9.4 já decidiu (`'Inter'` como preferência, sem Google Fonts, já validado que `fonts.googleapis.com` não está acessível neste ambiente) — nenhuma mudança nova aqui, conforme instrução de não adicionar dependência externa sem necessidade.

### 2.7 Ícones
- Nenhuma substituição em massa. Revisão pontual apenas onde a auditoria encontrar inconsistência real (ex: dois ícones diferentes usados para o mesmo conceito em telas diferentes) — a ser confirmado durante a implementação, não uma lista fechada agora, para não prometer mudança que a auditoria de código não sustente.

## Parte 3 — O que este plano não faz

- Não altera nenhuma cor de status (`--verde`, `--amarelo`, `--vermelho`, `--critico`) — confirmado que continuam exatamente como estão.
- Não altera modelo de dados, Services, regras de negócio, navegação ou estrutura de telas.
- Não cria uma versão mobile separada — os mesmos componentes recebem tratamento responsivo, não uma interface paralela.
- Não adiciona nenhuma dependência de rede nova.

## Parte 4 — Validação planejada (após implementação)

- Reteste visual dos 5 breakpoints pedidos (375/390/768/1024/1440), com foco nos 3 pontos de quebra já confirmados nesta auditoria.
- Confirmação de que as 4 cores de status permanecem com os valores exatos, por teste automatizado (mesmo padrão já usado em sprints anteriores).
- Bateria de regressão completa (17 rotas, 10 abas do perfil, matching histórico, menu mobile, modo escuro).
- Teste a partir de zip extraído em ambiente limpo.

---

Aguardo aprovação deste diagnóstico e plano — em particular a composição do logo na sidebar (2.1) e os 3 pontos de correção de responsividade (2.5) — antes de qualquer implementação.
