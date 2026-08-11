# Diagnóstico — Sincronização de Dados Mestres na Importação

**Baseado exclusivamente na implementação real (`js/importador.js`), verificada linha a linha e testada com planilhas reais reproduzindo os sintomas relatados — nenhuma conclusão aqui vem da documentação anterior.**

---

## Metodologia usada neste diagnóstico

Antes de propor qualquer correção, reproduzi o sintoma relatado ("Modelo, Quantidade de Alunos, Serviços, Plugins e Add-ons continuam vazios após a importação") com planilhas de teste construídas para isolar cada causa possível — não assumi nenhuma causa, testei cada hipótese e descartei as que não reproduziram o problema. As seções 2 a 6 abaixo são achados confirmados por teste real, não inferência sobre o código.

## 1. O que a importação reconhece hoje (mapeamento real, lido em `mapearColunas()`)

| Campo | Aliases reconhecidos hoje | Formato de coluna esperado |
|---|---|---|
| Cliente | `cliente` | 1 coluna, nome do cliente |
| Farol | `farol`, `farol do cliente` | 1 coluna |
| Risco de Churn | `risco` | 1 coluna |
| Motivos | `motivo` | 1 coluna |
| Descrição/Cenário | `descrição`, `descricao`, `cenário`, `cenario` | 1 coluna |
| Gerente de Contas | `gerente` | 1 coluna |
| Responsável CS | `responsável cs`, `responsavel cs` | 1 coluna |
| Valor Mensal | `média mensal`, `media mensal`, `valor mensal` | 1 coluna |
| Próxima Ação | `próxima ação`, `proxima acao` | 1 coluna |
| Status Visita | `status visita` | 1 coluna |
| Segmento | `influência`, `influencia`, `segmento` | 1 coluna |
| Modelo de Atendimento (CS) | `modelo de atendimento` | 1 coluna |
| Cidade | `cidade`, `município`, `municipio` | 1 coluna |
| UF | `uf`, `estado` | 1 coluna |
| Modelo (Cloud/On Premise) | `modelo`, `ambiente`, `cloud`, `on premise`, `on-premise` | 1 coluna |
| Quantidade de Alunos | `quantidade de alunos`, `qtd alunos`, `qtd. alunos`, `alunos contratados`, `licenciamento`, `nº de alunos`, `numero de alunos` | 1 coluna |
| Status do Contrato | `status do contrato`, `status contrato` | 1 coluna |
| Datas de Contrato | `data de início/término`, `início/fim da vigência`, `próxima renovação` | 1 coluna cada |
| Serviços Contratados | `serviços contratados`, `servicos contratados`, `serviços`, `servicos` | **1 única coluna, com múltiplos nomes separados por vírgula/ponto-e-vírgula** |
| Soluções Contratadas | `soluções contratadas`, `solucoes contratadas`, `soluções`, `solucoes` | **1 única coluna, com múltiplos nomes separados por vírgula/ponto-e-vírgula** |

**Campos citados no pedido de sincronização que nunca tiveram nenhum reconhecimento de importação, em nenhuma sprint** (confirmado por busca no código — zero ocorrências): Nome Oficial, Nome de Exibição, Sigla, Nome Curto.

**Campos citados no pedido que ainda não existem no modelo de dados**, porque pertencem à Sprint v0.10 (pausada antes de qualquer implementação): Cliente Estratégico, Gerente de Projetos, Versão do Lyceum, Banco de Dados.

## 2. Causa raiz #1 (confirmada por teste) — Serviços/Plugins/Add-ons não são reconhecidos quando cada categoria vem em coluna própria

**Reproduzido**: planilha com colunas "Plugins", "Add-ons" e "Macrofuncionalidades" separadas (formato plausível, já que são exatamente as categorias do Catálogo) — nenhuma foi reconhecida, porque `colServicos`/`colSolucoes` só procuram por colunas cujo *nome* contenha literalmente "serviços" ou "soluções". "Plugins" e "Add-ons" como palavras não fazem parte de nenhum alias.

**Reproduzido também**: planilha no formato de checklist — uma coluna por item do catálogo (ex: coluna "Sustentação" com valor "Sim"/"Não", coluna "Banco de Horas" com "Sim"/"Não") — **zero serviços reconhecidos**, mesmo com o nome da coluna sendo idêntico ao nome exato do item no Catálogo. O mecanismo atual não tem nenhuma lógica que procure "existe uma coluna com o nome de um item do catálogo?" — só sabe procurar uma coluna "guarda-chuva" com múltiplos nomes dentro, separados por vírgula.

**Isto é, muito provavelmente, a causa real do sintoma relatado** — planilhas de gestão de carteira comumente usam o formato de checklist (uma coluna por serviço/plugin/add-on, com Sim/Não ou X), não uma única coluna de texto livre com nomes concatenados.

## 3. Causa raiz #2 (confirmada por teste) — Nomes de coluna abreviados ou com variação não coberta

**Reproduzido**: coluna chamada "GC" (abreviação comum de "Gerente de Contas") não é reconhecida — o alias `colGerente` só cobre a substring `'gerente'`. "CS" isolado (abreviação de "Responsável CS") também não é reconhecido pelo mesmo motivo.

**Reproduzido**: "Qtde Alunos" (abreviação alternativa de "Quantidade") não bate com nenhum dos 7 aliases já cadastrados para Quantidade de Alunos — todos usam "Qtd" ou a palavra completa, nenhum cobre "Qtde".

**Reproduzido**: "Serviço"/"Solução" no singular não são reconhecidos — os aliases só cobrem o plural ("serviços"/"soluções"). Uma planilha com nomenclatura no singular (comum em português, dependendo de quem construiu a planilha) fica sem nenhum dos dois campos.

**Reproduzido**: "Tipo de Hospedagem" como nome de coluna para Modelo não é reconhecido — o alias de `colModelo` procura pela palavra "modelo"/"ambiente"/"cloud"/"on premise" **no nome da coluna**, não no valor da célula. Se a planilha usa um nome de coluna sem nenhuma dessas palavras, o campo não é encontrado mesmo que o valor da célula seja exatamente "Cloud" ou "On Premise".

## 4. Causa raiz #3 (confirmada por leitura de código, não testada isoladamente porque não há nada a reproduzir) — Nome Oficial, Nome de Exibição e Sigla nunca tiveram reconhecimento de importação

Estes 3 campos foram criados no modelo de dados nas sprints v0.8.0/v0.9.0, mas **em nenhum momento** foi adicionado a `mapearColunas()`/`aplicarLinha()` o reconhecimento correspondente. Não é um bug de matching de nome de coluna — é uma funcionalidade que nunca chegou a ser escrita, apesar do campo existir no modelo desde duas sprints atrás.

## 5. Causa raiz #4 (estrutural, não um bug pontual) — o mecanismo de match de string usa `includes()` simples, sem tolerância a pequenas variações

Toda a lógica de reconhecimento de coluna (`findCol`) funciona por correspondência exata (após lowercase/trim) ou por `String.includes()` de uma lista fixa de sinônimos escritos à mão. Isso significa que:
- Qualquer variação não prevista explicitamente (abreviação diferente, singular/plural, ordem de palavras diferente, erro de digitação na planilha) simplesmente não é reconhecida — silenciosamente, sem nenhum aviso ao usuário além do texto genérico "Colunas não encontradas" no preview (que só lista as 4 colunas de `COLUNAS_ESPERADAS`, não avisa sobre nenhum dos campos "novos" da Central de Informações).
- O sistema **nunca informa quais campos específicos da Central de Informações não foram reconhecidos** — só avisa sobre as 4 colunas históricas (`Cliente`, `Farol do Cliente`, `Risco de Churn`, `Gerente de Contas`). Um usuário que importa uma planilha com "GC" em vez de "Gerente de Contas" não recebe nenhum sinal de que esse campo específico não foi sincronizado — o preview mostra "Estrutura de colunas compatível" (checando só as 4 colunas históricas) mesmo que 10 outros campos relevantes não tenham sido reconhecidos.

## 6. O que já funciona corretamente (confirmado por teste, para não corrigir o que não está quebrado)

- Se a planilha usa exatamente os nomes/formatos já previstos ("Cidade", "UF", "Modelo" com valor "Cloud"/"On Premise" na célula, "Quantidade de Alunos", e uma única coluna "Serviços Contratados" com nomes separados por vírgula), a sincronização funciona perfeitamente — testado e confirmado, incluindo sobre a base real de 67 clientes, sem duplicar nenhum cliente.
- O merge de `contrato` (preservando datas já cadastradas quando a planilha só traz o status) funciona corretamente.
- Nenhum dado operacional (visitas, SACs, planos, sinais de risco, anotações, documentos, histórico) é tocado pela importação — confirmado lendo `aplicarLinha()` por completo: a função só escreve em `cadastro` e no snapshot mensal, nunca em nenhuma sub-coleção operacional.

## 7. Resumo das causas raiz, por prioridade de impacto

| # | Causa | Impacto | Confirmado por |
|---|---|---|---|
| 1 | Serviços/Plugins/Add-ons não reconhecidos quando vêm em colunas separadas por categoria ou item (formato checklist) | **Alto** — provavelmente a causa principal do sintoma relatado | Teste reproduzido |
| 2 | Aliases de nome de coluna insuficientes (abreviações "GC"/"CS"/"Qtde", singular, nomes de coluna sem palavra-chave prevista) | **Alto** — afeta Gerente de Contas, Responsável CS, Quantidade de Alunos, Modelo, Serviços, Soluções | Teste reproduzido |
| 3 | Nome Oficial/Nome de Exibição/Sigla nunca tiveram reconhecimento de importação | **Médio** — funcionalidade nunca implementada, não regressão | Leitura de código |
| 4 | Nenhum aviso ao usuário sobre quais campos específicos não foram reconhecidos | **Médio** — mascara os problemas 1 e 2, dificultando percepção do usuário | Leitura de código |
| 5 | Correspondência de coluna por `includes()` de lista fixa, sem tolerância a variação não prevista | **Estrutural** — causa raiz comum dos problemas 1, 2 e 3 | Leitura de código |

## 8. O que este diagnóstico não determina ainda

Este documento apenas diagnostica. Não decide ainda: (a) se a solução é expandir a lista de aliases indefinidamente (abordagem atual, que sempre vai deixar alguma variação de fora) ou desenhar um mecanismo mais tolerante (ex: normalização mais agressiva de nome de coluna, ou permitir reconhecimento por *conteúdo* da coluna quando o nome não bate); (b) qual o formato real da planilha do usuário (uma coluna por categoria? por item? uma única coluna com nomes concatenados?) — isso precisa ser confirmado antes de desenhar a correção, para não construir uma solução que continue não cobrindo o formato real; (c) se o mecanismo de aviso ao usuário (achado #4) deve ser expandido para listar todos os campos não reconhecidos, não só os 4 históricos.

Aguardando decisão sobre esses três pontos antes de propor o plano de correção.
