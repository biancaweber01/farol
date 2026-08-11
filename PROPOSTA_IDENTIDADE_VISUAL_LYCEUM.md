# Proposta de Identidade Visual — Farol alinhado ao Ecossistema Lyceum

**Status: ✅ APROVADA E IMPLEMENTADA — ver `CHANGELOG.md` para o registro completo da implementação.**

---

## 1. Fontes usadas nesta pesquisa

Esta proposta não é uma opinião estética livre — é baseada em duas fontes primárias reais, verificadas antes de qualquer sugestão de cor ou tipografia:

1. **["Nova marca Lyceum: entenda o processo de rebranding"](https://blog.lyceum.com.br/nova-marca-lyceum/)** — post oficial do blog do Lyceum (Techne), publicado em 2020 e atualizado em 2021, que explica em detalhe a intenção simbólica por trás da identidade visual atual da marca.
2. **Dados extraídos do site oficial `lyceum.com.br`** — cores reais em uso, capturadas via Brandfetch (agregador de dados de marca que lê diretamente do site).

Nenhuma cor ou tipografia abaixo foi inventada ou "aproximada de memória" — cada uma é rastreável a uma dessas duas fontes.

## 2. O que a fonte primária revela sobre a intenção da marca Lyceum

O post oficial do rebranding é explícito sobre o significado pretendido de cada elemento:

> *"[...] optou-se pela 'confiança' e 'intelecto', representados, respectivamente, pelo azul e amarelo."*

> *"[...] escolheu-se o ar como elemento representativo de um sistema eficiente e capaz de controlar fluxos e processos de forma transparente e fluida [...] isso é enfatizado pela ideia de curvas presente na tipologia da palavra Lyceum e no movimento ascendente da letra Y."*

> *"O tsuru é o origami do pássaro grou [...] simboliza a flexibilidade do sistema. Já seu movimento ascendente representa o crescimento e a prosperidade dos clientes."*

Três atributos centrais, então: **confiança** (azul), **intelecto/inteligência** (amarelo), **fluidez e crescimento** (curvas, movimento ascendente). Isso é coerente com o próprio propósito do Farol — uma ferramenta de Customer Success que existe para dar confiança e inteligência sobre a saúde da carteira, e para mostrar crescimento (retenção, expansão) ao longo do tempo.

## 3. Paleta de cores real do Lyceum (dados extraídos do site oficial)

| Cor | Hex | Nome de referência | Papel na marca Lyceum |
|---|---|---|---|
| 🔵 | `#052C65` | Deep Sapphire | Cor primária — confiança |
| 🟡 | `#FFCD39` | Sunglow | Cor de destaque — intelecto |
| ⚫ | `#161719` | Woodsmoke | Texto/contraste escuro |

## 4. Estado atual do Farol (confirmado no código, `css/style.css`)

```css
--primary:     #155EEF;  /* azul genérico de SaaS, sem relação com o Lyceum */
--primary-dark:#1046C4;
--primary-bg:  #EFF4FF;
--amarelo:     #EAB308;  /* já existe, mas usado só como cor de STATUS (farol/atenção) */
--font: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', Roboto, Helvetica, Arial, sans-serif;
```

**Achado importante para esta proposta**: o Farol já usa uma cor amarela (`#EAB308`) — mas com um significado totalmente diferente do "amarelo Lyceum" (ela marca o farol de atenção/risco médio de um cliente, um status, não a marca do produto). Isso significa que a proposta abaixo precisa **diferenciar deliberadamente** essas duas cores, para nunca criar ambiguidade visual entre "isso é a cor da marca Farol/Lyceum" e "isso é um alerta de atenção sobre um cliente".

## 5. Proposta de paleta

### 5.1 Cor primária — adotar o azul real do Lyceum
```css
--primary:      #052C65;  /* era #155EEF — agora o "Deep Sapphire" real do Lyceum */
--primary-dark: #031F47;  /* tom mais escuro do mesmo azul, para hover/estados ativos */
--primary-bg:   #E8EDF5;  /* tom muito claro do mesmo azul, para fundos sutis (já existe esse padrão hoje) */
```

**Por que isso, e não simplesmente usar o azul genérico atual**: `#052C65` é bem mais escuro e saturado que o azul atual (`#155EEF`). Isso muda a sensação de toda a interface — de um SaaS azul-claro genérico para algo mais próximo da seriedade/confiança institucional que a própria marca Lyceum busca. É uma decisão deliberada de peso visual, não só de tom.

### 5.2 Cor de destaque da marca — usar o amarelo Lyceum, mas isolado do amarelo de status
```css
--marca-destaque: #FFCD39;  /* "Sunglow" — usar APENAS em elementos de identidade
                                (ex: barra lateral, logotipo, splash de loading),
                                NUNCA em badges de farol/status */
--amarelo:         #EAB308;  /* mantido exatamente como está hoje — continua sendo
                                a cor de status "Atenção", sem nenhuma alteração */
```

Este é o ponto mais importante de toda a proposta: **duas variáveis amarelas distintas, com papéis que nunca se misturam**. `--marca-destaque` só aparece em elementos que comunicam "isto é o produto Farol/Lyceum" (por exemplo, um detalhe na barra lateral, o ícone da aba do navegador, uma tela de carregamento). `--amarelo` continua exatamente como já funciona hoje — farol amarelo, health score em atenção — sem nenhuma mudança de significado ou de código funcional.

### 5.3 Cores de status — mantidas sem alteração
```css
--verde:    #16A34A;  /* sem alteração */
--vermelho: #DC2626;  /* sem alteração */
--critico:  #7F1D1D;  /* sem alteração */
```

Nenhuma cor de status (farol, risco, gravidade) muda nesta proposta — o objetivo é alinhar a identidade de **marca**, não redesenhar o sistema de comunicação visual que já funciona e já foi testado extensivamente em múltiplas sprints.

## 6. Proposta de tipografia

Hoje o Farol usa exclusivamente fontes de sistema (`-apple-system`, `Segoe UI`, etc.) — sem nenhuma tipografia própria. A fonte oficial usada pelo site institucional do Lyceum não pôde ser identificada com certeza técnica nesta pesquisa (o `web_fetch` extrai conteúdo textual, não a declaração exata de `font-family` do CSS do site) — por isso, esta proposta **não afirma qual fonte o site usa**, e propõe uma alternativa coerente com a intenção descrita (curvas, fluidez), não uma cópia:

```css
--font: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
```

**Justificativa**: `Inter` já está na lista de fallback atual (então já é usada por qualquer usuário que a tenha instalada) — a mudança é só trazê-la como fonte carregada via Google Fonts (`fonts.googleapis.com`, já permitido pela configuração de rede do ambiente) em vez de depender do sistema operacional do usuário. `Inter` tem curvas suaves e boa legibilidade em densidade de dados (tabelas, dashboards) — coerente com "fluidez" sem ser uma cópia arriscada de uma fonte de marca de terceiro que eu não confirmei com certeza.

> **Nota de implementação (adicionada após a aprovação, antes de codificar)**: ao testar o acesso a `fonts.googleapis.com` no momento da implementação, a chamada retornou `403` — bloqueada pela lista de domínios permitidos deste ambiente de desenvolvimento, que não inclui esse domínio. Como não é possível confirmar, de dentro deste ambiente, que o carregamento funcionaria de fato no navegador do usuário final, e como o projeto já segue deliberadamente o princípio de "100% vendorizado, sem dependência de CDN externo em runtime" (mesmo critério já usado para decidir contra bibliotecas de Kanban em sprint anterior), a implementação final **não inclui o `<link>` do Google Fonts**. `'Inter'` permanece na `--font` apenas como primeira preferência — funciona perfeitamente para qualquer usuário que já tenha essa fonte instalada no sistema operacional, e cai graciosamente para o mesmo fallback de sempre para quem não tem, sem nenhuma dependência de rede nova. Se o carregamento via Google Fonts vier a ser desejado no futuro, a alternativa mais alinhada ao padrão do projeto seria baixar os arquivos `.woff2` da fonte e vendorizá-los localmente (mesmo tratamento já dado a Chart.js, SheetJS, PapaParse e Font Awesome).

## 7. O que esta proposta explicitamente NÃO faz

- **Não reproduz o logotipo do Lyceum.** Reproduzir a marca visual de um produto de terceiro (mesmo sendo o "produto-pai" do Farol) é diferente de alinhar uma paleta de cores institucional — o Farol continua com seu próprio nome, ícone e identidade, apenas com cores mais alinhadas ao ecossistema em que vive.
- **Não altera nenhuma cor de status** (farol, health score, risco, gravidade) — são sistemas de comunicação visual já testados e usados por múltiplas sprints; misturar "cor de marca" com "cor de dado" seria confuso para quem usa o sistema todos os dias.
- **Não implementa nada.** Esta é uma proposta para aprovação, seguindo a mesma disciplina de todo o projeto: desenhar e aprovar antes de tocar em código.

## 8. Resumo das mudanças propostas, para decisão rápida

| Variável CSS | Valor atual | Valor proposto | Risco de confusão? |
|---|---|---|---|
| `--primary` | `#155EEF` | `#052C65` | Nenhum — troca direta |
| `--primary-dark` | `#1046C4` | `#031F47` | Nenhum |
| `--primary-bg` | `#EFF4FF` | `#E8EDF5` | Nenhum |
| `--marca-destaque` (nova) | não existe | `#FFCD39` | Baixo, se usado só em elementos de marca (ver 5.2) |
| `--amarelo` (status) | `#EAB308` | `#EAB308` (sem alteração) | — |
| `--font` | fontes de sistema | `'Inter'` via Google Fonts | Nenhum |

## 9. Modo escuro (decisão tomada durante a implementação, não explícita na proposta original)

A proposta original não especificava o comportamento do modo escuro, que já tinha (e continua tendo) suas próprias variantes de `--primary`/`--primary-dark`/`--primary-bg`, mais claras que o modo claro para manter legibilidade sobre fundo escuro. Na implementação, essas variantes foram recalculadas a partir do novo azul institucional (`#052C65`), seguindo a mesma lógica de contraste já existente — não os valores antigos, genéricos:

```css
html.dark {
  --primary: #6D93D6;
  --primary-dark: #8FACE3;
  --primary-bg: #1A2740;
}
```

`--marca-destaque` (`#FFCD39`) não recebeu variante própria no modo escuro — o amarelo já tem contraste suficiente sobre fundo escuro sem ajuste adicional, testado visualmente antes de considerar a implementação concluída.

---

Aguardo aprovação desta proposta — em particular a decisão de adotar o azul institucional mais escuro (`#052C65`, seção 5.1) e a separação entre cor de marca e cor de status (seção 5.2) — antes de qualquer implementação em `css/style.css`.
