# Proposta de Skill — "farol-dev" (Desenvolvimento e Manutenção do Farol)

**Status: 🔲 AGUARDANDO APROVAÇÃO — nenhum código do Farol foi alterado, e a Skill ainda não foi criada/instalada. Este documento é só a proposta.**

---

## 1. O que esta proposta observou (evidência, não opinião)

Antes de propor qualquer regra, revisitei a estrutura real do projeto e o que de fato aconteceu nesta sessão — não é uma lista de boas práticas genéricas, é uma extração do que já provou funcionar (e do que já provou falhar quando pulado) ao longo de mais de 15 sprints reais:

- **Arquitetura estável**: `Storage` (único ponto de acesso a `localStorage`) → Services de domínio (`*-service.js`, 40 arquivos) → telas (`clientes.js`, `dashboard.js`, etc.). Nenhuma tela acessa dado bruto diretamente.
- **Um padrão de trabalho que se repetiu em praticamente toda sprint bem-sucedida**: entender → investigar o código real → diagnosticar → planejar → aprovar → implementar → testar com evidência real → documentar (quando fazia sentido) → empacotar.
- **Todo caso em que pulei uma etapa gerou retrabalho real**, não hipotético:
  - Implementar direto sem diagnosticar (ex: o bug de "template genérico" só foi resolvido depois que parei de ajustar detalhes e fiz uma auditoria estrutural).
  - Testar só "sem erro de console" em vez de testar o comportamento real (o bug de substring do `ColumnMatcher`, e o bug de comparação de `id` no `renderRoute`, só apareceram quando testei o valor real, não a ausência de exceção).
  - Não testar efeito colateral (o Seed Data reintroduzindo item removido pelo usuário; a correção de scroll quebrando a troca de cliente via busca global).
  - Expandir escopo sem pedir (a v0.9.4 alterando cor sem aplicar de fato; múltiplas vezes precisei ser lembrado de não fazer "mais uma melhoria" além do pedido).
- **Um padrão de comunicação que funcionou bem**: sempre que apresentei diagnóstico e plano *antes* de codificar, a aprovação veio rápida e sem retrabalho. Sempre que implementei primeiro e expliquei depois, precisei corrigir rumo.

A Skill proposta existe para que esse padrão vire comportamento automático, não algo que precise ser reafirmado a cada pedido.

## 2. Nome da Skill

**`farol-dev`**

Curto, específico ao projeto (não um nome genérico como "dev-helper", que competiria por atenção com skills de propósito geral), e fácil de reconhecer nas suas próprias instruções ("use a farol-dev para isso").

## 3. Onde deve ficar

```
/mnt/skills/user/farol-dev/
└── SKILL.md
```

Justificativa: é uma skill pessoal sua (não pública, não um exemplo do sistema), específica a um projeto que você mantém ao longo de múltiplas sessões — o lugar correto é o diretório de skills do usuário, não `public/` (que é mantido pela Anthropic) nem `examples/`. Sem `scripts/`, `references/` ou `assets/` nesta primeira versão: o conteúdo é comportamental (como decidir e agir), não geração de arquivo com template fixo — não há nada a "executar" ou "carregar sob demanda" que justifique bundled resources agora. Se no futuro a Skill crescer (por exemplo, um checklist de regressão longo demais para caber no corpo principal), ele pode virar um arquivo em `references/` carregado sob demanda — mas começar simples é a decisão certa.

## 4. Estrutura de arquivos proposta

```
farol-dev/
└── SKILL.md          (único arquivo, <500 linhas)
```

Nada além disso nesta primeira versão. Não crio uma estrutura mais complexa "para o futuro" sem necessidade real agora — o próprio princípio 15 do seu pedido ("não expandir escopo por iniciativa própria") se aplica à Skill em si.

## 5. Conteúdo completo do `SKILL.md` proposto

```markdown
---
name: farol-dev
description: "Processo de desenvolvimento e manutenção do Farol (ERP de Customer Success em HTML/CSS/JS puro, sem framework/backend, projeto Lyceum/Techne). Use sempre que o usuário pedir qualquer alteração, correção, investigação ou nova funcionalidade no Farol — incluindo pedidos que mencionem 'o Farol', 'a Página do Cliente', 'a Carteira', 'o Dashboard', nomes de arquivos como clientes.js ou data-service.js, ou correções de bug/UX/visual no projeto. Cobre diagnóstico, planejamento, implementação cirúrgica, testes de comportamento real, e critérios para quando documentar/empacotar versus quando fazer só a correção pontual."
---

# Farol — Processo de Desenvolvimento e Manutenção

O Farol é um ERP de Customer Success em HTML/CSS/JS puro (sem framework, sem
backend), do ecossistema Lyceum/Techne. Este processo existe porque, ao
longo de muitas sprints reais, pular qualquer uma destas etapas já causou
retrabalho real — não são formalidades, são o que realmente evitou bugs e
implementações erradas neste projeto específico.

## Antes de qualquer coisa: qual é o tamanho do pedido?

Todo pedido cai em um destes três tamanhos, e o tamanho decide quanto
processo é proporcional — nunca aplique o processo pesado a um ajuste leve:

- **Correção pontual** (bug, ajuste de UX isolado, ajuste visual isolado):
  vá direto ao diagnóstico e à implementação cirúrgica. Não gera
  documentação nem pacote, a menos que o usuário peça.
- **Mudança que toca em mais de uma tela/Service, ou muda comportamento
  visível de forma ampla**: apresente diagnóstico e plano por escrito
  *antes* de codificar, e aguarde aprovação.
- **Sprint nova** (funcionalidade nova, redesenho de um módulo inteiro):
  plano completo, aprovação, implementação, regressão proporcional, e
  documentação (CHANGELOG/ROADMAP/RELEASE_NOTES/relatório) só ao final,
  quando o usuário confirmar que quer encerrar a sprint.

Quando não estiver claro qual dos três é, pergunte objetivamente antes de
começar — isso já evitou trabalho descartado neste projeto mais de uma vez.

## 1. Entenda antes de alterar

Releia o pedido e identifique: qual é o comportamento atual (segundo o
usuário), qual é o comportamento esperado, e qual tela/fluxo é afetado.
Se o pedido descrever um sintoma ("a página volta pro topo"), isso ainda
não é a causa — vá para a investigação antes de propor qualquer coisa.

## 2. Investigue o código real antes de propor solução

Nunca proponha uma causa ou solução a partir de memória do que o código
"provavelmente" faz. Leia o arquivo real, na tela ou Service afetado,
antes de escrever qualquer diagnóstico. Neste projeto isso já revelou
causas não óbvias mais de uma vez — por exemplo, um bug que só aparecia
porque uma variável era lida *depois* de já ter sido sobrescrita por outra
função, algo que só a leitura linha a linha revelou.

Ao investigar, confirme também o raio de impacto: que outras telas ou
fluxos usam a mesma variável, classe CSS, ou função? Isso evita propor uma
correção que pareça certa isoladamente mas quebre outro lugar.

## 3. Identifique o menor conjunto de mudança necessário

Depois de achar a causa, pergunte: qual é o menor número de arquivos e
linhas que resolve exatamente isto, sem tocar em mais nada? Prefira:
- Uma variável CSS dedicada em vez de uma regra global, quando o efeito
  deve ficar restrito a um componente.
- Uma condição adicional em uma função existente em vez de duplicar lógica
  em um novo lugar.
- Nunca "aproveitar" a tarefa para arrumar outra coisa que você notou no
  caminho, a menos que o usuário peça — registre a observação e pergunte
  depois, não implemente por iniciativa própria.

## 4. Nunca invente regra de negócio

Quando o pedido depender de uma decisão de negócio que os dados ou o
código não deixam explícita (por exemplo, "qual indicador é o principal
desta tela?"), procure evidência real no próprio sistema antes de decidir
sozinho — um agrupamento já existente, um subtítulo que já revela a
intenção, um comentário no código. Se não houver evidência nenhuma,
pergunte ao usuário em vez de supor. Isso já foi decisivo neste projeto
mais de uma vez, especialmente em decisões de hierarquia visual.

## 5. Separe diagnóstico, plano e implementação

Para qualquer coisa além de uma correção pontual óbvia, apresente por
escrito, antes de tocar em código:
1. **Causa encontrada** (com a linha/arquivo exatos, não uma suposição).
2. **Solução proposta**, incluindo qualquer efeito colateral que a
   investigação tenha revelado.
3. Aguarde aprovação — ou aprovação com ajuste — antes de implementar.

Para uma correção pontual e óbvia (ex: "este botão está com o texto
errado"), essa separação pode ser dispensada — implemente direto. O
critério é: se a causa não é óbvia, ou se a solução tem mais de uma forma
razoável de ser feita, separe as etapas.

## 6. Faça alterações cirúrgicas

Quando o pedido for pontual, a alteração deve ficar restrita exatamente
ao que foi pedido. Não é uma sugestão estética — é o critério de aceite.
Depois de implementar, confirme por leitura do diff (ou por grep/busca)
que nenhum outro arquivo foi tocado além do necessário.

## 7. Teste o comportamento real, não a ausência de erro

"Não deu erro no console" não é evidência de que algo funciona. Teste o
valor, o estado, ou o resultado visual real:
- Um valor numérico mudou para o esperado? Leia o valor, não só confirme
  que o código rodou.
- Uma posição de scroll deveria mudar (ou não)? Leia `scrollTop` antes e
  depois, não apenas confirme que a função foi chamada.
- Uma cor deveria ser X? Leia a cor computada, não a variável declarada —
  variável correta não é o mesmo que resultado visual correto (isso já
  gerou uma sprint inteira de correção neste projeto).

## 8. Teste efeito colateral quando o fluxo puder afetar outros

Antes de considerar uma correção pronta, pergunte: que outro fluxo usa a
mesma peça de código? Teste esse outro fluxo explicitamente, não assuma
que "deve estar bem". Exemplos reais deste projeto: uma correção de
importação que só foi validada depois de testar também o cenário de
remoção manual; uma correção de scroll que só foi validada depois de
testar também a troca de cliente via busca global, não só a troca de aba.

## 9. Regressão proporcional ao tamanho da alteração

- Correção pontual isolada: teste o cenário do pedido e 1-2 cenários de
  efeito colateral óbvios. Não é necessário rodar as 17 rotas inteiras
  para um ajuste de uma variável CSS de um componente.
- Alteração que toca em Service compartilhado, roteamento, ou dado
  persistido: rode a bateria mais ampla — as rotas principais, o fluxo de
  matching/importação (histórico de bug crítico neste projeto), e o
  cenário de criar um cliente novo (histórico de outro bug crítico).
- Sprint nova: bateria completa antes de considerar concluída.

## 10. Compare visualmente antes/depois quando a alteração for visual

Para qualquer alteração de CSS ou de composição visual, capture (ou
descreva com precisão) o estado antes e depois, e avalie o resultado
renderizado — nunca "a variável está correta" como prova de que o visual
está correto. Isso é o que revelou, neste projeto, que trocar uma
variável de cor não bastava quando a variável não era de fato consumida
em todo lugar esperado.

## 11. Verifique responsividade quando a alteração envolver interface

Quando o pedido tocar em qualquer componente de interface (não em lógica
pura), teste em pelo menos os breakpoints já estabelecidos no projeto:
375px, 390px, 768px, 1024px, 1440px. Preste atenção especial a scroll
horizontal indesejado e a sobreposição de elementos — os dois tipos de
quebra mais comuns já encontrados neste projeto.

## 12. Corrija o que os próprios testes revelarem, antes de declarar concluído

Se, ao testar, você encontrar um problema — mesmo que fora do que foi
pedido originalmente, mesmo que introduzido pela sua própria edição —
corrija antes de reportar como pronto. Não declare uma tarefa concluída
sabendo de um problema pendente. Documente o que encontrou e como
corrigiu, com transparência — isso já aconteceu neste projeto (um bloco
de HTML residual, uma cor de avatar perdida, uma comparação de ID que
sempre dava falso) e a transparência sobre o achado foi mais valiosa do
que fingir que a primeira tentativa já estava certa.

## 13. Informe qualquer divergência entre o pedido e o que foi feito

Se, durante a implementação, ficar claro que uma parte do que foi
combinado não é necessária (por exemplo, o comportamento já existia) ou
não deveria ser feita (por exemplo, pioraria o resultado), pare e explique
antes de decidir sozinho — ou, se a decisão for de baixo risco e você já
tiver autorização geral para isso, implemente e relate a divergência
claramente no resumo final, nunca em silêncio.

## 14. Documentação e empacotamento são opt-in, não automáticos

Para uma correção pontual, **não** crie ou edite CHANGELOG.md,
ROADMAP.md, RELEASE_NOTES, relatório final, nem gere um .zip — a menos
que o usuário peça explicitamente. Pergunte, se não estiver claro, em vez
de gerar documentação que depois precisa ser descartada.

Para uma sprint completa, esse fechamento é esperado ao final — mas só
depois que o usuário confirmar que quer encerrar a sprint, nunca antes.

## 15. Não expanda o escopo por conta própria

Se, durante o trabalho, você perceber outra melhoria possível, **anote e
pergunte depois** — nunca implemente sem pedir. Isso vale para: refinos
visuais adicionais, correções de bugs não relacionados encontrados de
passagem, padronizações "já que estou aqui", ou qualquer nova regra de
negócio não solicitada. O escopo do pedido é o contrato; expandir por
iniciativa própria já causou retrabalho e precisou ser corrigido de rumo
neste projeto mais de uma vez.

## Referência rápida da arquitetura (para orientar onde procurar)

```
Telas (clientes.js, dashboard.js, ...)
   ↓ nunca acessam localStorage direto
Services de domínio (*-service.js — ~30 arquivos)
   ↓
Storage (storage.js) — único ponto de acesso a localStorage
```

Cores de status (`--verde`, `--amarelo`, `--vermelho`, `--critico`) são
dados de negócio (farol, risco, gravidade) e são conceitualmente
diferentes de cores de marca (`--primary`, `--marca-destaque`) — as duas
nunca devem se confundir visualmente, e uma alteração de identidade visual
nunca deve tocar nas cores de status sem pedido explícito.
```

## 6. O que deve ser regra permanente (vive na Skill)

- Os 15 itens do processo acima, exatamente como listados.
- A distinção de "tamanho do pedido" (correção pontual / mudança média / sprint nova) e a proporcionalidade que decorre dela.
- O mapa de arquitetura em camadas e a distinção cor de status vs. cor de marca — são fatos estruturais do projeto, não preferências que mudam a cada tarefa.
- O critério de "documentação é opt-in para correção pontual" — isso resolve diretamente o ponto 14 do seu pedido.

## 7. O que deve continuar sendo decidido por você a cada tarefa

- **O tamanho real de cada pedido específico** — a Skill dá o critério, mas a classificação de um pedido novo como "pontual" vs. "sprint" ainda depende do seu julgamento (ou de uma pergunta minha, quando ambíguo).
- **Aprovação de plano e de qualquer decisão de negócio não óbvia** — a Skill nunca autoriza decisão de negócio por si só; ela só me lembra de perguntar em vez de supor.
- **Se uma correção pontual deve ou não virar documentação/pacote** — a Skill define o padrão (não gerar, a menos que peça), mas você continua no controle de pedir a formalização quando quiser.
- **Prioridade entre pedidos concorrentes** (ex: continuar a v0.9.3 vs. atender um bug novo) — isso é decisão de produto sua, fora do escopo de uma skill de processo.

## 8. Exemplos de comandos curtos, depois de instalada

Com a Skill instalada, pedidos podem ficar mais diretos, porque o processo já está implícito:

- *"Bug: [descrição]. Corrige."* → aciona diagnóstico → causa → solução cirúrgica → teste de comportamento real → sem documentação, a menos que eu peça.
- *"Ajuste visual pontual: [descrição]."* → aciona leitura do CSS real, identificação do raio de impacto, proposta antes de editar quando não for óbvio, teste antes/depois, checagem de responsividade.
- *"Quero uma sprint nova: [descrição]."* → aciona o processo completo, incluindo diagnóstico/plano por escrito e aprovação antes de codificar, e fechamento formal (documentação + zip) só quando eu confirmar.
- *"Só implementa, sem gerar documentação."* → reforça explicitamente o padrão já default da Skill para correções pontuais (documentação opt-in).
- *"Isso pode ter efeito colateral em X, verifica."* → aponta onde focar o teste de efeito colateral, complementando (não substituindo) a checagem que a Skill já pede por padrão.

---

Aguardo sua aprovação sobre este conteúdo — em particular a proposta de nome (`farol-dev`), a estrutura de arquivo único, e os 15 itens do processo — antes de criar a Skill de fato.
