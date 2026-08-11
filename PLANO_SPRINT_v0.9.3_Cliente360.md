# Plano de Implementação (revisado) — Sprint v0.10 "Cliente 360°"

**Status: 🔲 AGUARDANDO APROVAÇÃO — nenhum código foi escrito para produzir este plano. Substitui integralmente o plano anterior.**

---

## 0. O que mudou desde o plano anterior

O plano anterior propunha 6 abas novas. Esta revisão inverte a decisão central: **nenhuma aba nova é criada**. As 10 abas operacionais (Resumo, Timeline, Visitas, Plano de Ação, SACs, Sinais de Risco, Anotações, Documentos, Histórico, Indicadores) permanecem exatamente como estão — exceto o **Resumo**, que deixa de ser um resumo de atividade recente e se torna o Cliente 360°: 8 cards que centralizam praticamente toda a informação mestre do cliente, eliminando a necessidade de navegar para entender a situação da instituição.

## 1. Impacto real na arquitetura existente (análise antes de qualquer código)

### 1.1 A "Central de Informações" (bloco fixo, v0.8.0) é absorvida pelo Resumo, não mantida em paralelo
Hoje existe um bloco `renderCentralInformacoes()`, fixo no topo da página, **antes** das abas — com 5 `info-card`s (Informações Gerais, Modelo & Licenciamento, Contrato, Serviços Contratados, Soluções Contratadas). Ele já cobre boa parte dos Cards 1, 3, 4 e 5 pedidos, com exatamente o padrão visual (`info-card`, `info-row`, `info-check`) que faz sentido reaproveitar.

**Decisão:** este bloco é removido do topo fixo e seu conteúdo passa a viver *dentro* da aba Resumo, como os cards pedidos. Isso evita a duplicação óbvia de mostrar a mesma informação duas vezes (uma vez fixa, outra dentro do Resumo) e é exatamente o que "reduzir navegação, sem duplicar dados" exige. O HTML e a lógica de leitura de cada `info-card` são reaproveitados quase sem alteração — muda o lugar onde aparecem, não como são calculados.

### 1.2 O `renderTabResumo()` atual (v0.9.0) é reescrito, não remendado
A versão atual do Resumo (introduzida na v0.9.0) já tem 8 cards, mas organizados por *tipo de atividade recente* (cenário do mês, insights automáticos, comercial resumido, riscos ativos, anotações recentes, última visita/reunião, próximos compromissos, planos/SACs abertos) — um propósito diferente do que os 8 cards agora pedidos (visão estruturada de dado mestre: identidade, equipe, modelo, contrato, produtos, contatos, CS, churn). Não é uma reorganização visual — é uma tela nova, embora reaproveitando quase todo o texto/lógica de leitura já escrita.

**Decisão:** os elementos do Resumo atual que não têm um lugar correspondente nos 8 novos cards (Descrição do cenário atual, Insights automáticos, Planos abertos, SACs abertos, Evolução mensal Farol/Risco/Health) **não desaparecem** — são reposicionados como cards adicionais, depois dos 8 pedidos, no mesmo Resumo. O pedido não instruiu removê-los, e eles têm valor real (insights automáticos, por exemplo, é o único lugar do sistema que sintetiza alertas automáticos por cliente) — omiti-los seria uma perda de funcionalidade que ninguém pediu.

### 1.3 Modais de edição existentes (`abrirModalInfoComercial`, `abrirModalSolucoes`) são mantidos e reaproveitados
Os botões que abrem esses modais migram do cabeçalho da Central de Informações para dentro dos cards correspondentes no Resumo — a lógica interna dos modais não muda.

### 1.4 A importação já reconhece a maior parte dos campos novos (achado real, confirmado no código)
Cidade, UF, Modelo, Quantidade de Alunos, Serviços Contratados e Soluções Contratadas **já são reconhecidos automaticamente pela importação desde a v0.9.0** (`js/importador.js`, função `mapearColunas`/`aplicarLinha`). O trabalho novo desta sprint é bem menor do que o pedido sugere: só 4 campos genuinamente novos (Versão do Lyceum, Banco de Dados, Cliente Estratégico, Gerente de Projetos) precisam de reconhecimento novo.

## 2. Modelo de dados

### 2.1 Novos campos no cadastro do cliente (raiz)
```js
cnpj: null,
versaoLyceum: null,
bancoDados: null,
clienteEstrategico: false,   // booleano, independente de `segmento`
gerenteProjetos: null,       // 3º campo da Equipe Techne
```

### 2.2 Novos campos de Customer Success — apenas leitura consolidada, sem duplicar fonte
`Farol` e `Health Score` já existem (snapshot mensal / `Health.calcular()`); `Última visita` já é calculada; `Cadência de visita`/`Frequência de contato` já existem no cadastro (`cadenciaVisita`, `frequenciaContato` — ver seed) e são as mesmas fontes que o Card 7 (ampliado, ver ajuste do usuário) exibe como "Frequência de contato" e "Frequência de visita", sem duplicar. `Última reunião`/`Próxima reunião` são calculadas com o mesmo critério já usado no Resumo atual (`visita.tipo === 'Reunião'`, distinguindo de visita comum), sem exigir campo novo. Genuinamente novos, só os dois campos de contato manual:
```js
proximaVisita: null,
ultimoContato: null,
proximoContato: null,
```
Vivem no cadastro porque são datas planejadas/registradas manualmente pelo CS, não calculadas. O Card 7 (Customer Success), após o ajuste do usuário, passa a exibir: Farol, Health Score, Última Visita, Próxima Visita, Último Contato, Próximo Contato, Próxima Ação, **Última Reunião, Próxima Reunião, Frequência de Contato, Frequência de Visita** — todos lidos das fontes já existentes ou dos 3 campos novos acima, nunca duplicando.

### 2.3 Card 8 — Churn (retenção), estrutura própria e independente de Sinal de Risco
```js
churn: {
  emRetencao: false,          // "Cliente em retenção" — novo, distinto de "solicitou"
  solicitou: false,
  dataSolicitacao: null,
  dataEfetiva: null,          // novo nesta revisão (não estava no plano anterior)
  concorrenteId: null,        // referência ao catálogo de concorrentes (2.4), não string livre
  motivo: null,
  observacoes: null,
  valorAnualPerdido: null,    // novo, opcional
},
```
Confirmado no código: `RiscoService`/`sinaisRisco` não são tocados — Churn é um objeto de dados totalmente separado, exatamente como pedido ("Não utilizar Sinal de Risco").

### 2.4 Catálogo de Concorrentes — novo, configurável, seguindo o padrão já usado pelo Catálogo de Soluções
```js
// DEFAULT_CONFIG.catalogoConcorrentes, populado via SeedDataService (mesmo
// mecanismo criado na v0.9.1 — nova categoria de seed, exatamente o caso de
// uso que o SeedDataService já foi desenhado para receber sem alteração na
// chamada feita pelo DataService):
[
  { id, nome: 'Totvs', ativo: true },
  { id, nome: 'Jacad', ativo: true },
  { id, nome: 'Gennera', ativo: true },
  { id, nome: 'Sponte', ativo: true },
  { id, nome: 'Perseus', ativo: true },
  { id, nome: 'Outros', ativo: true },
  { id, nome: 'Não informado', ativo: true },
]
```
Cadastrável em Configurações, na mesma aba "Catálogo de Soluções" (nova sub-seção) ou em aba própria — decisão de UI a confirmar no plano de UI (seção 5), mas o mecanismo de dados é reaproveitamento direto do `SeedDataService` e do padrão de CRUD já usado por `SolucaoService`.

### 2.5 Nova sub-coleção `contatos` (Card 6)
```js
{ id, nome, cargo, email, telefone, observacoes, criadoEm }
```
Mesmo padrão de `anotacoes`/`documentos` — array simples, sem ciclo de vida.

**Todos os campos novos recebem defaults automaticamente** nos 3 pontos já existentes de inicialização (`_buildFromSeed`, `_load`, `createCliente`), preservando qualquer valor já existente em bancos salvos — mesmo mecanismo usado em todas as sprints anteriores desde a v0.8.0.

## 3. Novos Services

### `ContatoService` (novo, molde direto de `AnotacaoService`)
```
listarPorCliente(cliente), criar(clienteId, dados, usuario), atualizar(clienteId, contatoId, patch), remover(clienteId, contatoId)
```

### `ConcorrenteService` (novo, molde direto de `SolucaoService`, mas sem categoria)
```
listar(), listarAtivos(), obterPorId(id), criar(dados), atualizar(id, patch), ativar(id), desativar(id), remover(id)
```

### `ChurnService` (novo — regra de negócio do objeto `churn`, incluindo o destaque de cabeçalho)
```
obter(cliente)                 // retorna cliente.cadastro.churn
estaEmRetencao(cliente)        // churn.emRetencao === true
estaSolicitado(cliente)        // churn.solicitou === true
atualizar(clienteId, patch, usuario)   // grava + audita (reaproveita appendHistorico já existente)
```
Separado de `RiscoService` de propósito — são conceitos e ciclos de vida diferentes, exatamente como o pedido exige.

**Nenhum outro Service novo.** `SolucaoService`, `RiscoService`, `UsuarioService`, `SeedDataService` são reaproveitados sem alteração de API.

## 4. Arquivos a criar

| Arquivo | Conteúdo |
|---|---|
| `js/contato-service.js` | `ContatoService` |
| `js/concorrente-service.js` | `ConcorrenteService` |
| `js/churn-service.js` | `ChurnService` |

## 5. Arquivos a alterar

| Arquivo | Alteração |
|---|---|
| `js/data-service.js` | Novos campos (2.1, 2.2, 2.3, 2.5); `catalogoConcorrentes` em `DEFAULT_CONFIG` (vazio — populado via Seed Data, não hardcoded, mesmo princípio já corrigido na v0.9.1) |
| `js/seed-data-service.js` | Nova função `aplicarCatalogoConcorrentes()`, chamada dentro de `aplicarTodos()` — extensão do mecanismo já preparado para isso desde a v0.9.1, sem alterar a assinatura pública |
| `data/seed-defaults.js` | Nova constante `window.SEED_DEFAULTS.catalogoConcorrentes` com os 7 itens pedidos |
| `js/clientes.js` | **Reescrita de `renderTabResumo()`** com os 8 novos cards + os cards remanescentes do Resumo atual (1.2); remoção de `renderCentralInformacoes()` como bloco fixo (conteúdo absorvido); atualização/criação dos modais de edição correspondentes a cada card; destaque visual de churn no cabeçalho (mesmo padrão do badge de Sinal de Risco já existente) |
| `js/importador.js` | 4 novos campos reconhecidos (Versão do Lyceum, Banco de Dados, Cliente Estratégico, Gerente de Projetos), com aliases de coluna, seguindo exatamente o padrão já estabelecido na v0.9.0 |
| `js/configuracoes.js` | Nova aba ou sub-seção para o Catálogo de Concorrentes (CRUD), reaproveitando o padrão visual já usado pela aba "Catálogo de Soluções" |
| `index.html` | Registrar os 3 novos Services na ordem de carregamento |
| `CHANGELOG.md`, `ROADMAP.md`, `RELEASE_NOTES_v0.10.md` | Documentação da sprint; ROADMAP com "Cadastro de Colaboradores" como baixa prioridade, exatamente como já pedido na primeira versão do pedido |

## 6. O que NÃO será feito (confirmando os limites, incluindo a revisão)

- Nenhuma aba nova.
- Nenhum Dashboard, IA, indicador novo, automação, cadastro de colaboradores, workflow de retenção ou regra inteligente.
- Sinal de Risco (`RiscoService`, `riscos.js`, aba "Sinais de Risco") não é alterado — Churn é estrutura própria.
- `SeedDataService.aplicarTodos()` mantém a mesma assinatura pública — só ganha uma chamada interna nova.

## 7. Destaque visual de churn no cabeçalho

Mesmo padrão já usado para o badge de Sinal de Risco ativo (`#badge-sinais-ativos`, cor de alerta, clicável) — um novo badge condicional, visível quando `churn.solicitou` ou `churn.emRetencao` for verdadeiro, com cor distinta (proposta: laranja/vermelho escuro, para não ser confundido visualmente com o badge de Sinal de Risco) e clique que leva direto ao Card 8 dentro do Resumo (scroll, já que não há mais aba própria).

## 8. Revisão crítica planejada (pós-implementação)

- Bateria de regressão completa: 17 rotas, as 10 abas (incluindo o novo Resumo), CRUD de Contatos, CRUD de Concorrentes em Configurações, fluxo de Churn completo.
- Confirmação explícita de que nenhuma das 9 abas operacionais restantes (fora o Resumo) teve qualquer alteração de comportamento.
- Confirmação de que a remoção da Central de Informações fixa não deixou nenhuma informação inacessível — tudo que estava lá precisa estar em algum card do novo Resumo.
- Teste de importação com planilha contendo os 4 campos genuinamente novos.
- Confirmação de que `SeedDataService.aplicarTodos()` continua funcionando para Catálogo de Soluções exatamente como antes, com o Catálogo de Concorrentes sendo a prova real de que o mecanismo é extensível sem alteração de assinatura (validação do que foi projetado, mas nunca testado, na v0.9.1).

---

Aguardo aprovação deste plano revisado antes de escrever qualquer código.
