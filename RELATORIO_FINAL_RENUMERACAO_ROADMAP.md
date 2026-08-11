# Relatório Final — Renumeração Oficial do Roadmap

**Status: ✅ CONCLUÍDA**

---

## Objetivo

Oficializar uma nova numeração de versões para o Farol, refletindo a estratégia real do produto — não mais a ordem cronológica em que cada sprint foi implementada. Nenhum código foi alterado por esta sprint; o trabalho foi inteiramente de reescrita e correção de documentação.

## Mapeamento oficial aplicado

| Conteúdo real entregue | Numeração antiga | Numeração oficial nova |
|---|---|---|
| Meu Dia / Feed Inteligente | Não versionada | **v0.6.0** |
| Preparação estrutural (Usuário, OrigemRef) | Não versionada / "pré-v0.7.0" | **v0.7.0** |
| Evolução da Página do Cliente | v0.8.0 (nome já usado durante a implementação) | **v0.8.0** *(sem mudança de número)* |
| Sinais de Risco | v0.8.0 | **v0.10.0** |
| Auditoria Completa / Regressão Sistêmica | v0.9.0 | **v0.10.1** *(decisão tomada com o usuário: patch de qualidade sobre a v0.10.0, não uma versão própria na sequência principal)* |
| Oportunidades CS (ainda não implementada) | v0.7.0 (planejada) | **v0.9.0** (planejada) |
| Relacionamento (novo) | — | v0.11.0 (planejada) |
| Preparação para Reuniões (novo) | — | v0.12.0 (planejada) |
| DataSync | fora de escopo | v0.13.0 (planejada, fora de escopo) |
| Produtividade e UX (novo, absorve Fatia 4/5/6 antigas) | — | v0.14.0 (planejada) |

## Arquivos criados

| Arquivo | Motivo |
|---|---|
| `RELEASE_NOTES_v0.8.0.md` | Nunca havia sido escrito para a Evolução da Página do Cliente (a v0.8.0 antiga era Sinais de Risco) |
| `RELATORIO_FINAL_RENUMERACAO_ROADMAP.md` | Este documento |

## Arquivos renomeados

| Nome antigo | Nome novo |
|---|---|
| `RELEASE_NOTES_v0.8.0.md` (Sinais de Risco) | `RELEASE_NOTES_v0.10.0.md` |
| `RELATORIO_FINAL_SPRINT_v0.8.0.md` | `RELATORIO_FINAL_SPRINT_v0.10.0.md` |
| `CHECKLIST_FUNCIONAL_v0.9.0.md` | `CHECKLIST_FUNCIONAL_v0.10.1.md` |
| `MATRIZ_RASTREABILIDADE_v0.9.0.md` | `MATRIZ_RASTREABILIDADE_v0.10.1.md` |
| `RELATORIO_FINAL_SPRINT_v0.9.0.md` | `RELATORIO_FINAL_SPRINT_v0.10.1.md` |
| `REVISAO_ARQUITETURAL_pre-v0.7.0.md` | `REVISAO_ARQUITETURAL_pre-v0.9.0.md` |

## Arquivos com conteúdo interno corrigido (além do nome)

Todos os 6 arquivos renomeados acima também tiveram o número de versão corrigido **dentro do texto** (títulos, referências cruzadas a outros documentos, nomes de zip citados). Além disso:
- **`RELATORIO_FINAL_SPRINT_v0.10.1.md`**: corrigido um erro de atribuição pré-existente na numeração antiga — o texto original atribuía a correção do detector de "sem visita" à "v0.8.0/Meu Dia", quando Meu Dia nunca foi v0.8.0 em nenhuma numeração (era sempre "não versionada", agora v0.6.0). Corrigido para refletir a numeração correta.
- **`CHANGELOG.md`**: reescrito por completo, reordenando todas as entradas na nova sequência cronológica inversa (mais recente primeiro): v0.8.0 → v0.7.0 → v0.10.1 → v0.10.0 → v0.6.0 → v0.5.0 → entradas não versionadas anteriores. Todo o conteúdo técnico de cada entrada foi preservado integralmente — apenas números, títulos e referências cruzadas foram corrigidos.
- **`ROADMAP.md`**: reescrito por completo, com tabela de referência oficial no topo, as 4 novas versões planejadas (v0.11.0 a v0.14.0) detalhadas, e a nota explícita de que a numeração reflete estratégia de produto, não ordem cronológica de implementação.

## Serviços criados

Nenhum. Esta sprint não alterou código — apenas documentação.

## Funcionalidades implementadas

Nenhuma funcionalidade nova. A única mudança observável ao usuário é a numeração exibida na documentação (nenhuma versão é exibida dentro da própria aplicação além do rodapé "Farol v0.5.0 Preview", que não foi alterado nesta sprint).

## Integrações realizadas

Nenhuma.

## Testes executados

### Validação de consistência de documentação
- Busca sistemática por todas as ocorrências de `v0.7.0`, `v0.8.0`, `v0.9.0` em todos os 6 arquivos renomeados, confirmando que cada uma foi corrigida para o número certo.
- Busca final em todos os arquivos `.md` do projeto por qualquer combinação restante de "v0.8.0 + Sinais de Risco" ou "v0.9.0 + Auditoria" (as duas associações incorretas que a renumeração precisava eliminar) — nenhuma encontrada.
- Confirmado que as únicas ocorrências restantes de referências cruzadas são as notas explicativas de renumeração, escritas propositalmente no topo de `CHANGELOG.md` e `ROADMAP.md`.
- Confirmado que os 6 documentos referenciados pelo novo `ROADMAP.md` existem de fato no projeto (nenhum link morto).

### Bateria de regressão completa (código)
Como esta sprint não alterou nenhum arquivo `.js`, a bateria serviu para confirmar que a reescrita de documentação não teve nenhum efeito colateral sobre o sistema:
```
17 rotas sem erro
7 abas de Configurações sem erro (incluindo Catálogo de Soluções)
10 abas do perfil do cliente sem erro
Central de Informações presente
Informações comerciais e soluções salvas corretamente
Cliente novo aceita sinal de risco (regressão crítica da v0.8.0)
Matching de importação continua funcionando (regressão crítica histórica)
Dashboard Executivo com seção de Informações Comerciais
7 usuários da v0.7.0 continuam presentes
Modo escuro

RESULTADO: 13/13 testes passaram — 0 erros de console
```

## Resultado da bateria de regressão a partir do zip extraído

Ver seção de entrega abaixo — o zip final foi empacotado e testado a partir de uma extração limpa e independente, repetindo a mesma bateria.

## Limitações conhecidas

- **Nenhuma limitação nova foi introduzida.** Todas as limitações já registradas nas versões anteriores (agora renumeradas) permanecem válidas e estão documentadas no `CHANGELOG.md` e no `ROADMAP.md` sob os números corretos.
- **A numeração "v0.10.1" para a sprint de Auditoria foi uma decisão tomada explicitamente com o usuário durante esta sprint** (patch de qualidade sobre a v0.10.0, não uma versão própria na sequência principal de 14 versões) — está documentada como tal em todos os arquivos afetados, para que não seja confundida com uma versão de funcionalidade no futuro.
- **O rodapé da aplicação continua exibindo "Farol v0.5.0 Preview"** — não foi alterado nesta sprint porque não houve pedido para atualizar a versão exibida na interface, apenas a documentação. Vale avaliar se deveria refletir a versão mais recente (v0.8.0) numa próxima sprint, já que hoje a UI mostra um número desatualizado frente à documentação.

## Próximos passos sugeridos

1. **Avaliar se o rodapé da aplicação deveria exibir a versão mais recente** (v0.8.0, ou "v0.8.0 Preview") em vez do "v0.5.0 Preview" atual, para consistência entre UI e documentação.
2. **Seguir para a v0.9.0 (Oportunidades CS)**, agora com toda a documentação — `CHANGELOG.md`, `ROADMAP.md` e os relatórios individuais — consistente com a numeração oficial, sem risco de confusão em referências cruzadas futuras.
3. **Ao concluir cada versão futura (v0.9.0 em diante), nomear os documentos já com o número final desde o início**, evitando o retrabalho de renumeração que esta sprint precisou fazer.

---

**Entrega:** `farol-v0.8.0.zip`, testado a partir de extração limpa e independente, 0 erros de console, toda a documentação consistente com a numeração oficial v0.5.0 → v0.14.0.

---

**Nota histórica (adicionada após a v0.9.0 ser implementada):** este relatório documenta a renumeração como ela era no momento em que foi escrita — Oportunidades CS ainda reservada como v0.9.0 planejada. Por decisão de produto na sprint seguinte, a v0.9.0 foi redirecionada para uma segunda sprint de Central de Informações do Cliente, e Oportunidades CS foi renumerada novamente, para v0.15.0. Ver `ROADMAP.md` para a tabela de referência oficial atual. O conteúdo acima permanece inalterado como registro histórico do que era verdade em seu momento.
