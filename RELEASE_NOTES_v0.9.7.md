# Release Notes — Farol v0.9.7

**Sprint: Refinamento Visual 2.0 — Composição Estrutural**

Esta versão faz o Farol deixar de parecer um template genérico de dashboard e passar a comunicar identidade própria do ecossistema Lyceum em toda a interface — não apenas nas cores.

---

## Objetivo da sprint

Depois da versão anterior (v0.9.6), a avaliação foi honesta: o resultado ainda parecia "o mesmo dashboard, com algumas melhorias de CSS e a logo do Lyceum". As cores estavam corretas, mas a identidade continuava confinada a um canto da tela. Esta sprint ataca o problema real: **onde a cor de marca vive na composição da tela**, não apenas se a variável de cor está certa.

## Principais mudanças

### A cor de marca deixou de estar confinada à barra lateral
- **Barra superior (topbar)** agora tem fundo azul institucional — antes era branca e quase se confundia com o fundo da página.
- **Títulos de cada página** ("Dashboard", "Meu Dia", etc.) agora usam a cor da marca.
- **Os indicadores mais importantes** de cada painel (Dashboard e Dashboard Executivo) agora têm destaque visual real — fundo azul sólido, não apenas uma borda fina que passava despercebida.

### A Página do Cliente ganhou um cabeçalho de verdade
O topo da página de cada cliente foi redesenhado como um "cartão de identidade" real — uma faixa azul com o avatar, nome e status do cliente, separada visualmente das informações numéricas (valores, health score, última visita) abaixo. Antes, tudo era um único bloco branco sem hierarquia.

### A logo do Lyceum e o nome "Farol" agora formam uma composição única
Antes, os dois elementos ficavam simplesmente um acima do outro. Agora há uma linha divisória entre eles, deixando claro: "Lyceum é o ecossistema, Farol é o produto" — uma decisão de design, não apenas posicionamento.

### Painéis organizados em seções reais
No Dashboard e no Dashboard Executivo, os indicadores agora estão organizados em seções com título e uma marca visual de identidade (antes, a maioria dos grupos de indicadores não tinha nenhum título separando-os).

### Tabelas e resumo do dia com mais identidade
O cabeçalho das tabelas (como a Visão da Carteira) ganhou cor de marca, deixando de parecer uma planilha genérica. O card "Hoje você possui", na tela Meu Dia, agora se destaca visualmente do restante da lista, já que é o resumo mais importante do dia.

## Impacto visual

A diferença agora é perceptível imediatamente, sem precisar comparar código: a cor de marca aparece em pelo menos 6 pontos diferentes de cada tela (barra lateral, barra superior, título, indicadores principais, cabeçalhos de seção, títulos de card), em vez de apenas um. O amarelo institucional do Lyceum, que antes só aparecia dentro da própria logo, agora tem um papel visual real como cor de destaque — usado com moderação, nunca como cor dominante.

## Responsividade

Todos os elementos novos foram testados nos mesmos 5 tamanhos de tela já validados anteriormente (celular pequeno, celular comum, tablet, notebook, desktop) — incluindo o novo cabeçalho da Página do Cliente e as novas seções de indicadores, que nunca tinham sido testados em telas pequenas antes desta sprint. Nenhum problema de quebra de layout foi encontrado.

## Validações realizadas

- Comparação visual direta entre o estado anterior (documentado) e o estado atual, tela por tela, nas 6 telas mais usadas do sistema.
- Confirmação de que nenhum indicador de negócio (Verde, Amarelo, Vermelho, Crítico) teve sua cor alterada.
- Bateria completa de testes automatizados, sem nenhum erro.
- Validação a partir do arquivo final (ZIP), extraído em uma pasta completamente separada, simulando uma instalação nova.

## Divergências entre o plano inicial e a implementação final

- **P2 (fundo geral da aplicação, ajustes finos de espaçamento) foi avaliado e, deliberadamente, não implementado.** Depois de aplicar as mudanças principais (chamadas de P0 e P1 no planejamento), avaliamos visualmente as 6 telas e concluímos que a evolução já é clara e suficiente. Implementar mais mudanças apenas para "completar a lista" não traria benefício real e poderia até prejudicar o equilíbrio visual já alcançado.
- Durante a reestruturação do cabeçalho da Página do Cliente, dois pequenos erros foram cometidos e corrigidos antes de prosseguir: um trecho de código sem função que sobrou de uma edição, e a cor do avatar do cliente (que representa visualmente o Health Score) foi perdida por um instante e precisou ser restaurada. Nenhum dos dois chegou a ficar na versão final.

## O que continua garantido, sem alteração

- Nenhuma cor de indicador de negócio foi alterada.
- Nenhum dado, funcionalidade ou regra de negócio foi tocado.
- A responsividade já corrigida em versões anteriores continua funcionando.
- Nada foi exagerado — sem gradientes decorativos, efeitos de vidro ou animações chamativas.

## Próximos passos

- Retomar a Sprint do Cliente 360°, agora com a identidade visual do Farol madura, consolidada em quatro etapas.
- P2 permanece registrado como opção futura, não descartado — pode ser retomado se uma avaliação futura identificar necessidade real.

---

*Farol v0.9.7 — Refinamento Visual 2.0: Composição Estrutural.*
