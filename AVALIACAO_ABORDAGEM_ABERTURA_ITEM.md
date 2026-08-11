# Avaliação de Abordagem — Como "Abrir o Registro Específico" Sem Modo de Edição

**Status: 🔲 AGUARDANDO SUA DECISÃO — nenhum código foi alterado. Assim que você confirmar a abordagem, implemento tudo (esta decisão + o restante do diagnóstico já aprovado) na mesma leva, sem nova rodada de aprovação.**

---

## Pergunta que você fez, respondida objetivamente

**Existe alternativa que não seja abrir o modal de edição? Sim, existe — e é tecnicamente viável sem criar uma tela nova.**

## O que a investigação encontrou

Verifiquei, nos 4 módulos (Plano de Ação, Visitas, SACs, Sinais de Risco), se o card que já aparece na lista da Página do Cliente mostra o conteúdo completo do item, ou se só mostra um resumo que exigiria abrir algo para ver o resto.

**Confirmado nos 4 módulos: o card já mostra tudo.** Título, status, prioridade, datas, responsável, descrição/apontamentos, tópicos (no caso do Plano) — nenhum deles depende do modal para exibir informação; o modal só existe para *editar*. Isso muda a pergunta de "como abrir o item" para "como levar o olho do usuário até o card que já está na tela, dentro da lista".

## As duas abordagens reais, com o custo de cada uma

### Abordagem A — Reabrir o modal de edição (a que você pediu para evitar, se houver alternativa)
- Custo de implementação: baixo — a função já existe (`abrirModalPlano`, e equivalentes), só precisa ser chamada automaticamente.
- Problema: coloca o usuário em modo de edição sempre, mesmo que ele só quisesse localizar o item — exatamente o que você não quer.

### Abordagem B — Destacar e rolar até o card já existente na lista (recomendada)
- O usuário chega na aba certa, vê a lista normal, e o card do item clicado aparece com um destaque visual temporário (fundo levemente diferente, por alguns segundos) e a tela já rolada até ele — sem abrir nada, sem modo de edição. Se quiser editar, o botão de editar continua no mesmo lugar de sempre, agora já visível na tela.
- Custo de implementação, honesto: **não é gratuito**. Hoje não existe, em nenhum lugar do projeto, nenhum mecanismo de "destacar temporariamente um elemento" ou de "rolar até um elemento específico" — verifiquei e confirmei que isso não existe ainda. Precisa ser criado, mas é pequeno e reaproveitável:
  - Um `id` de elemento HTML por card (ex: `id="plano-${p.id}"`), nos 4 módulos.
  - Uma função pequena e única (`Utils.destacarElemento(id)`, por exemplo), criada uma vez e reaproveitada nos 4 módulos — não é 4 implementações diferentes, é uma função central chamada 4 vezes.
  - Uma classe CSS de destaque temporário, usando cores que **já existem** no design system (`--primary-bg`, já usada para indicar seleção/foco em outros lugares) — não é uma cor nova.

## Minha recomendação

**Abordagem B.** O custo adicional é real, mas pequeno e concentrado numa única função reaproveitada — não é uma tela nova, não é uma feature grande, é um padrão de UX (destacar o que foi procurado) que qualquer produto SaaS maduro tem, e que faz mais sentido com o que você descreveu: "primeiro entrar no contexto correto e identificar o registro selecionado", sem forçar edição.

## Como isso se encaixa no restante do plano já aprovado

Não muda nada da arquitetura de navegação já aprovada (`itemId` opcional na cadeia `goToCliente` → `navigate` → `renderRoute` → `renderPerfil` → cada `renderCliente`) — muda apenas o que acontece no final da cadeia, dentro de cada `renderCliente`: em vez de chamar `abrirModalPlano(cliente, item)` automaticamente, chama a nova função de destacar+rolar até o card já renderizado.

## Pergunta objetiva para você decidir

**Aprova a Abordagem B (destacar e rolar até o card, sem abrir modal), com o custo adicional descrito acima?** Ou prefere a Abordagem A (reabrir modal, menor custo de implementação, mas com o modo de edição automático que você queria evitar)?

Assim que você confirmar, implemento tudo — esta decisão e o restante do diagnóstico já aprovado — na mesma leva, mantendo os testes já previstos.
