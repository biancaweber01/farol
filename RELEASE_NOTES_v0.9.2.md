# Release Notes — Farol v0.9.2

**Sprint: Sincronização de Dados Mestres — reescrita arquitetural da importação**

Esta versão transforma a importação de planilha em um mecanismo robusto de sincronização, capaz de reconhecer diferentes formatos de planilha automaticamente — sem depender de uma estrutura única de colunas.

---

## Contexto

Depois da v0.9.1, ao reimportar a planilha oficial da carteira, alguns campos continuavam vazios mesmo existindo na planilha (Modelo, Quantidade de Alunos, Serviços, Plugins, Add-ons). Investigamos a fundo antes de corrigir: em vez de simplesmente adicionar mais variações de nome de coluna — solução que resolveria o problema de hoje, mas voltaria a acontecer com a próxima planilha diferente — reconstruímos o mecanismo de importação para reconhecer variações automaticamente.

## Novidades

### Reconhecimento de colunas muito mais inteligente
O sistema agora reconhece uma coluna mesmo quando o nome não é exatamente o esperado, usando múltiplas estratégias em sequência:
- Nome exatamente igual.
- Variação de singular/plural (ex: "Plugin" reconhece "Plugins" automaticamente, sem precisar cadastrar as duas formas).
- O nome de uma contém o da outra (ex: "Gerente de Contas Responsável" reconhece "Gerente de Contas").
- Correspondência aproximada, para abreviações não previstas (ex: "Qtde Alunos" é reconhecido como "Quantidade de Alunos").

### Serviços, Plugins e Add-ons: três formatos de planilha suportados
Esta era a lacuna mais importante. Agora o sistema reconhece automaticamente qualquer um destes formatos — e até uma combinação deles na mesma planilha:
1. Uma única coluna com todos os nomes juntos, separados por vírgula.
2. Uma coluna para cada categoria (Serviços, Plugins, Add-ons, Macrofuncionalidades).
3. Uma coluna para cada item do catálogo, com "Sim"/"Não" indicando se o cliente possui aquele item — o formato de checklist, muito comum em planilhas reais de gestão de carteira.

### Nome Oficial e Sigla agora são reconhecidos na importação
Esses dois campos existiam no cadastro desde versões anteriores, mas nunca tinham sido incluídos no reconhecimento automático da planilha — agora são sincronizados como qualquer outro campo.

### Diagnóstico detalhado ao final da importação
O resumo da importação agora mostra, em detalhe:
- Quais campos foram sincronizados com sucesso, e em quantos clientes.
- Quais valores foram encontrados mas ignorados, com o motivo (por exemplo, um valor de Modelo que não é "Cloud" nem "On Premise").
- Quais campos não foram encontrados em nenhuma coluna da planilha.

Também é possível conferir esse mesmo diagnóstico **antes** de confirmar a importação, através do link "Ver quais campos foram reconhecidos nesta planilha" na tela de pré-visualização.

## O que continua garantido, sem alteração

- **Nenhum dado operacional é apagado ou alterado pela importação** — visitas, SACs, planos de ação, sinais de risco, anotações, documentos e histórico permanecem intocados. A sincronização atualiza apenas os dados mestres (identificação, localização, modelo, contrato, serviços).
- **Nenhum cliente é duplicado** — o reconhecimento de qual linha da planilha corresponde a qual cliente já cadastrado continua funcionando exatamente como antes.

## Limitações conhecidas

- Nem toda variação de nome de coluna é reconhecida automaticamente — abreviações que truncam uma palavra no meio (como "Resp CS" em vez de "Responsável CS") podem não ser identificadas. Nesses casos, ajustar o nome da coluna na planilha resolve.
- Um Assistente de Importação, que permitiria mapear colunas manualmente e salvar esse mapeamento para reutilizar em importações futuras, não foi implementado nesta versão — mas o mecanismo já foi desenhado para permitir essa evolução sem precisar ser reescrito.
- Um histórico persistente de importações (data, quantidade de clientes atualizados/novos) também não foi implementado nesta versão, pelo mesmo motivo: a estrutura já está preparada, mas a funcionalidade em si ainda não existe.

## Próximos passos

- Validar a sincronização diretamente com a planilha oficial da carteira, confirmando campo a campo que os Dados Mestres foram reconhecidos corretamente.
- Retomar a Sprint de evolução para o Cliente 360°, agora com a base de sincronização de dados mestres resolvida.

---

*Farol v0.9.2 — Sincronização de Dados Mestres.*
