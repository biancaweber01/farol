# Plano de Implementação — Sincronização de Dados Mestres (arquitetura robusta de importação)

**Status: 🔲 AGUARDANDO APROVAÇÃO DA ARQUITETURA — nenhum código será escrito antes desta aprovação.**

Este plano substitui a abordagem "aumentar a lista de aliases" por um mecanismo de reconhecimento em camadas, desacoplado da gravação, com suporte nativo a múltiplos formatos de planilha — incluindo os três formatos possíveis de Serviços/Plugins/Add-ons pedidos explicitamente.

---

## 1. Princípio arquitetural central

Hoje, `mapearColunas()` e `aplicarLinha()` estão fundidas: a mesma função que decide "qual coluna é o Modelo" também decide "como gravar o Modelo no cadastro", com um `if` por campo. Isso é exatamente o que o pedido identificou como não escalável — cada campo novo, cada variação de nome, exige editar a mesma função monolítica.

**A separação proposta, em 3 camadas independentes:**

```
Camada 1 — RECONHECIMENTO (o quê)
  "Dada esta planilha, qual coluna corresponde ao campo X?"
  Múltiplas estratégias, em cadeia, cada uma mais tolerante que a anterior.
  Não sabe nada sobre como o dado será usado depois.

Camada 2 — EXTRAÇÃO (o valor)
  "Dada a coluna encontrada, qual é o valor utilizável para o campo X?"
  Normaliza formato (data, número, texto, booleano, lista) — não decide
  se grava ou não.

Camada 3 — GRAVAÇÃO (o quê fazer com o valor)
  "Dado o valor extraído e o cadastro atual, o que muda?"
  A mesma regra de sempre (nunca sobrescrever com vazio, nunca perder
  customização) — mas agora alimentada por um valor já resolvido, não
  lendo a planilha diretamente.
```

Cada camada é testável e substituível isoladamente. Adicionar um campo novo não exige tocar em `if`s espalhados — exige registrar uma nova entrada de configuração (seção 3).

## 2. Camada 1 — Reconhecimento de colunas: `ColumnMatcher` (novo módulo)

Em vez de uma função `findCol` com uma lista de sinônimos escrita à mão por campo, um mecanismo de estratégias em cadeia — mesmo espírito do `MatchingService` (que já resolve exatamente este tipo de problema, "reconhecer algo com variação de grafia", só que para nomes de cliente, não colunas). Não reaproveito o código do `MatchingService` diretamente porque o domínio é diferente (colunas de planilha, não nomes de cliente), mas replico o padrão de "camadas com confiança crescente".

### Estratégias, em ordem de aplicação:
1. **Exata**: nome da coluna, normalizado (minúsculo, sem acento/pontuação), é idêntico a um dos nomes registrados para o campo.
2. **Normalizada com singular/plural**: mesmo que a exata, mas removendo "s" final antes de comparar — resolve "Serviço" vs. "Serviços" sem precisar listar as duas formas manualmente.
3. **Por substring**: o nome da coluna contém um dos termos registrados (comportamento já existente hoje, mantido como estratégia de tolerância, não como única forma).
4. **Por similaridade (fuzzy, reaproveitando `MatchingService.similaridade`)**: para nomes de coluna que não batem por nenhuma das estratégias acima, mas têm alta similaridade textual (ex: "Qtde Alunos" vs. "Qtd Alunos") — com um limiar alto (mais estrito que o já usado para nomes de cliente, para evitar falso positivo em nomes de coluna, que são mais curtos e mais fáceis de colidir por acaso).

**Cada campo é configurado com uma lista pequena de nomes "canônicos"** (não uma lista de variações escritas à mão para cobrir cada abreviação futura) — as estratégias 2, 3 e 4 é que absorvem a variação, não a lista. Isso é o que resolve "escala mal": ao invés de adicionar "GC", "Gerente Comercial", "Responsável" à lista cada vez que aparece uma planilha nova, o sistema já tem uma chance real de reconhecer variações não previstas.

```js
// Exemplo de configuração de um campo — não é código de reconhecimento,
// é dado de configuração que o ColumnMatcher consome:
{ campo: 'gerenteContas', nomesCanonicos: ['Gerente de Contas', 'GC'], estrategias: ['exata', 'substring', 'fuzzy'] }
```

**Cada match retém a estratégia usada e o grau de confiança** — isso alimenta o diagnóstico ao usuário (seção 5): "Gerente de Contas foi reconhecido pela coluna 'GC' (correspondência aproximada, 92% de confiança)".

## 3. Registro central de campos — substitui os `if`s espalhados

Um único array de definições, um item por campo sincronizável — este é o "lugar único" que o pedido exige para evoluir sem alterar dezenas de `if`s:

```js
const CAMPOS_SINCRONIZAVEIS = [
  {
    campo: 'cidade', grupo: 'cadastro',
    nomesCanonicos: ['Cidade'],
    tipo: 'texto',
  },
  {
    campo: 'modelo', grupo: 'cadastro',
    nomesCanonicos: ['Modelo', 'Ambiente'],
    tipo: 'enum', valoresValidos: ['Cloud', 'On Premise'],
    // resolve sinônimos de VALOR (não só de coluna) — "Nuvem" -> "Cloud"
    sinonimosValor: { 'Cloud': ['nuvem'], 'On Premise': ['on-premise', 'local'] },
  },
  {
    campo: 'licenciamento.alunos', grupo: 'cadastro',
    nomesCanonicos: ['Quantidade de Alunos', 'Alunos Contratados'],
    tipo: 'numero',
  },
  // ... um item por campo, incluindo os que faltam hoje (Nome Oficial,
  // Nome de Exibição, Sigla — achado #3 do diagnóstico) e os 4 campos da
  // v0.10 que ainda não existem no modelo (ficam registrados aqui, mas
  // sem efeito, até o modelo de dados os receber — não é bloqueante para
  // este mecanismo, é preparação).
];
```

Adicionar um campo novo no futuro = adicionar um item a este array. Nenhuma outra parte do mecanismo precisa saber que o campo existe.

## 4. Serviços/Plugins/Add-ons — os três formatos, resolvidos por estratégia própria (não um `if` por formato)

Este é o ponto que o pedido marcou como "atenção especial". Proposta: um **detector de formato**, que roda uma vez por planilha (não por linha), decidindo qual dos 3 modos está em uso, e a partir daí usa a extração correspondente:

```
MODO A — Coluna única concatenada (já existe hoje)
  Uma coluna "Serviços Contratados" com "Sustentação, Banco de Horas".
  Detectado quando: existe uma coluna cujo nome bate com o campo
  "serviços"/"soluções" (Camada 1), E o valor de pelo menos uma célula
  contém um separador (vírgula/ponto-e-vírgula).

MODO B — Uma coluna por categoria
  Colunas "Serviços", "Plugins", "Add-ons", "Macrofuncionalidades", cada
  uma podendo conter múltiplos nomes (ou um único).
  Detectado quando: existem colunas cujo nome bate com uma das 4
  categorias do Catálogo (via Camada 1, incluindo a estratégia de
  singular/plural — "Plugins" reconhece a categoria "Plugin").

MODO C — Uma coluna por item do catálogo (checklist)
  Uma coluna "Sustentação" com "Sim"/"Não", uma coluna "PIX" com "Sim"/"Não".
  Detectado quando: o nome de uma coluna bate exatamente (ou por alta
  similaridade) com o nome de um item já cadastrado no Catálogo de
  Soluções (via SolucaoService.listarCatalogoAtivo()) — ou seja, este
  modo é o único que precisa consultar o Catálogo durante o
  reconhecimento, não só durante a gravação.
```

**Os três modos não são mutuamente exclusivos na detecção** — uma planilha real pode ter, por exemplo, Modo B para a maioria e nenhuma coluna de Modo C. O detector roda os três reconhecimentos e usa o que encontrar, combinando os resultados (uma solução pode ser identificada tanto por estar escrita na coluna "Serviços" quanto por ter sua própria coluna de checklist — o resultado final é a união dos itens contratados identificados por qualquer um dos três modos, sem duplicar).

Isso resolve o requisito central do pedido — "importar corretamente quando A, ou B, ou C" — sem um `if` de formato acoplado ao resto da lógica: o detector devolve uma lista de IDs de solução identificados, e o restante do pipeline nem precisa saber qual modo foi usado.

## 5. Diagnóstico detalhado ao usuário

O resumo pós-importação (`mostrarResumoFinal`) é estendido com uma seção nova, agregada por campo (não por cliente individual, para não sobrecarregar a leitura quando há muitas linhas):

```
Campos sincronizados com sucesso (X de Y clientes):
  ✅ Cidade (coluna "Cidade", correspondência exata)
  ✅ Modelo (coluna "Ambiente", correspondência exata de sinônimo de valor)
  ✅ Serviços (identificados via colunas de checklist: Sustentação, PIX, CRM)

Campos não encontrados na planilha:
  ⚠️ Sigla — nenhuma coluna correspondente identificada

Campos identificados mas com algum valor ignorado:
  ⚠️ Modelo — coluna "Ambiente" encontrada; em 3 linha(s) o valor não foi
     reconhecido como Cloud nem On Premise (ex: "Híbrido") e o campo não
     foi alterado nessas linhas
```

Isso é possível porque a Camada 1 (reconhecimento) e a Camada 2 (extração) já produzem, para cada campo e cada linha, um resultado estruturado (`{ campo, colunaEncontrada, estrategiaUsada, valorExtraido, aplicado, motivoNaoAplicado }`) — o diagnóstico é uma leitura agregada desses resultados, não uma lógica nova de rastreamento.

## 6. Arquivos a criar

| Arquivo | Conteúdo |
|---|---|
| `js/column-matcher.js` | `ColumnMatcher` — Camada 1, as 4 estratégias de reconhecimento de coluna, reaproveitando `MatchingService.similaridade` para a estratégia fuzzy |
| `js/campos-sincronizaveis.js` | O registro central de campos (seção 3) |

A detecção dos 3 modos de Serviços/Plugins/Add-ons (seção 4) fica como funções dentro do próprio `js/importador.js`, por serem específicas desse domínio (consultam `SolucaoService`) — não justificam um módulo próprio à parte, mas seguem o mesmo princípio de separação em camadas.

## 7. Arquivos a alterar

| Arquivo | Alteração |
|---|---|
| `js/importador.js` | `mapearColunas()` e `aplicarLinha()` substituídas pelo novo pipeline em 3 camadas; `mostrarResumoFinal()` estendida com o diagnóstico detalhado (seção 5) |
| `js/data-service.js` | Nenhuma alteração de modelo — este mecanismo só afeta *como* os dados chegam, não a estrutura de onde vivem |

**Nenhum Service de domínio existente é alterado** (`SolucaoService`, `MatchingService`, `ClienteService` continuam com a mesma API — o novo mecanismo os consome, não os modifica).

## 8. O que este plano preserva, sem alteração

- A garantia central já existente: nenhum dado operacional (visitas, SACs, planos, sinais de risco, anotações, documentos, histórico) é tocado pela importação.
- O fluxo de matching de cliente (`MatchingService.encontrarCliente`, resolução de conflitos, aliases) não é alterado — este plano é só sobre reconhecimento de **campos/colunas**, não de **clientes**.
- O princípio de nunca sobrescrever um valor bom com célula vazia ou valor não reconhecido.

## 9. Validação planejada (após aprovação e implementação)

- Testar com os 3 formatos de Serviços/Plugins/Add-ons isoladamente, e depois combinados na mesma planilha.
- Testar reconhecimento tolerante com as variações já identificadas no diagnóstico anterior ("GC", "CS", "Qtde Alunos", singular/plural, "Ambiente" para Modelo).
- Confirmar que o diagnóstico detalhado reporta corretamente campos sincronizados, não encontrados, e valores ignorados — usando os mesmos casos de teste do diagnóstico anterior.
- Bateria de regressão completa, incluindo o cenário histórico do bug de duplicação de clientes (Beneficência/CPV/Cesar) — este plano não toca no matching de cliente, mas precisa ser revalidado por disciplina, como em toda sprint anterior.
- Testar com uma planilha real do usuário, se disponível, para validar contra o formato real (não só os formatos hipotéticos testados durante o desenvolvimento).

---

Aguardo aprovação desta arquitetura — em particular a divisão em 3 camadas (seção 1), o mecanismo de detecção multi-modo para Serviços/Plugins/Add-ons (seção 4), e o formato do diagnóstico ao usuário (seção 5) — antes de escrever qualquer código.
