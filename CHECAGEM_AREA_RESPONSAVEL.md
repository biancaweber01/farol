# Checagem prévia — "Área responsável" do tópico (item 5 do pedido)

**Status: 🔲 AGUARDANDO SUA DECISÃO — nenhum código foi alterado. Esta é a única pendência antes de eu iniciar a implementação; todos os outros 7 pontos já aprovados serão implementados junto, na mesma leva, assim que esta decisão vier.**

---

## O que a auditoria encontrou

Busquei em todo o projeto por qualquer padrão já existente de "área", "setor" ou "departamento" — não existe uma lista com esse nome exato. **Mas existe algo semanticamente vizinho**: `categoriasMotivo`, uma lista já configurável em Configurações (aba de Domínios), hoje usada no campo "Motivos" do snapshot mensal do cliente (a mesma que a importação de planilha já reconhece):

```js
categoriasMotivo: ['Suporte', 'Fábrica', 'Implantação', 'Financeiro', 'Projetos', 'Infra', 'Sustentação', 'Comunicação / Governança', 'Sem Criticidade', 'Outro']
```

Essas são, na prática, áreas internas reais da operação Lyceum/Techne — mas o *propósito* do campo é diferente: `categoriasMotivo` descreve "qual foi o motivo/área associada à situação geral do cliente naquele mês", enquanto "Área responsável" de um tópico de plano precisa descrever "qual área da empresa é responsável por resolver este tópico específico". São conceitos próximos, não idênticos.

Confirmei também que o mecanismo de UI para qualquer lista configurável (`listaEditavel()`, em Configurações) já é 100% genérico — funciona para qualquer nova chave de configuração sem exigir nenhum código de interface novo, só uma entrada na função.

## As duas opções reais

**Opção A — Reaproveitar `categoriasMotivo` como a lista de Área responsável do tópico.**
- Vantagem: zero lista nova, reaproveita taxonomia que a equipe já usa e já mantém.
- Risco real: um mesmo array de configuração passa a ter dois significados diferentes dependendo de onde é usado (motivo do mês vs. área responsável do tópico) — se a equipe editar essa lista pensando só em um dos dois usos, o outro é afetado sem querer. Isso mistura dois conceitos numa única fonte de verdade.

**Opção B — Criar uma nova lista dedicada, `categoriasArea`, pré-populada com os mesmos valores de `categoriasMotivo` como ponto de partida (para ficar consistente com o vocabulário que a equipe já usa), mas como uma configuração própria, editável independentemente.**
- Vantagem: "Área responsável" e "Motivo do mês" continuam conceitualmente separados, cada um editável sem afetar o outro — mesmo padrão arquitetural já usado para as outras 4 categorias existentes (`categoriasAnotacao`, `categoriasSinalRisco`, `categoriasSolucao`, a própria `categoriasMotivo`).
- Custo: uma lista nova em `DEFAULT_CONFIG` (populada, não vazia — reaproveitando os valores já conhecidos, então nenhum trabalho de "inventar" categoria nova) e uma linha nova na tela de Configurações.

## Minha recomendação, para sua decisão

Opção B. O padrão arquitetural do projeto já trata "categoria configurável" como conceito reutilizável, mas sempre com uma lista própria por contexto de uso (nunca uma lista compartilhada entre dois propósitos diferentes) — reaproveitar `categoriasMotivo` diretamente romperia essa consistência sem necessidade real, já que criar a lista nova custa muito pouco (ela nasce populada com os mesmos nomes, não exige nenhum trabalho de definição de conteúdo).

## Pergunta objetiva para você decidir

1. **Opção A ou Opção B?**
2. Se Opção B: os valores iniciais de `categoriasArea` devem ser exatamente os mesmos de `categoriasMotivo` (Suporte, Fábrica, Implantação, Financeiro, Projetos, Infra, Sustentação, Comunicação / Governança, Sem Criticidade, Outro), ou você quer ajustar essa lista para o contexto específico de "área responsável por um tópico de plano de ação"?

Assim que você responder, eu implemento tudo — esta decisão e os 7 pontos já aprovados — na mesma leva, sem nova rodada de aprovação para o restante.
