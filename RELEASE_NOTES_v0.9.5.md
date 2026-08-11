# Release Notes — Farol v0.9.5

**Sprint: Identidade Visual Lyceum, Etapa 2 — aplicação real + responsividade**

Esta versão corrige pontos que a v0.9.4 deixou passar, e torna a nova identidade visual do Lyceum realmente perceptível em toda a aplicação — não apenas nas variáveis de cor.

---

## Contexto

Depois da v0.9.4, ficou claro que a mudança de identidade visual parecia restrita a "algumas cores". Fizemos uma auditoria real, lendo o código e testando visualmente em 5 tamanhos de tela diferentes, e confirmamos: o ícone mais visível de toda a aplicação — o da barra lateral — nunca tinha sido atualizado para a nova cor, e o mesmo acontecia em 6 gráficos do sistema.

## Novidades

### Logo oficial do Lyceum
A logo real do Lyceum (fornecida por você) agora faz parte da barra lateral, junto ao nome "Farol" — deixando claro que o Farol pertence ao ecossistema Lyceum. A logo está guardada dentro do próprio projeto, então continua funcionando mesmo sem internet, direto do ZIP ou publicado no GitHub Pages.

### A nova cor agora aparece em toda parte
- O ícone da barra lateral, que continuava azul antigo, agora usa a cor institucional do Lyceum.
- Todos os gráficos do sistema (Dashboard, Dashboard Executivo, Health Score do cliente) também foram atualizados — antes, cada gráfico tinha sua própria cor "grudada" no código, sem refletir a identidade visual.
- O item de menu selecionado na barra lateral agora tem um detalhe amarelo (a cor de destaque do Lyceum), sutil, sem se confundir com os indicadores de status dos clientes.

### Mais profundidade visual
Os cartões de informação (KPIs, resumos, indicadores) agora têm uma sombra suave, dando mais destaque e organização visual — antes dependiam só de uma linha fina para se diferenciar do fundo.

### Correções de responsividade
Encontramos e corrigimos três problemas reais ao testar o Farol em telas pequenas:
- Na tela "Meu Dia", o título quebrava em várias linhas de forma feia, e os botões ficavam desorganizados.
- Na Carteira, os botões de exportar (CSV, Excel, Imprimir) ficavam cortados na borda da tela.
- Na Página do Cliente — o problema mais sério — o botão "Editar cadastro" chegava a ficar por cima do nome do cliente, e o texto de "Gerente/CS" quebrava palavra por palavra, ilegível.

Todos os três foram corrigidos e testados novamente em celular pequeno, celular comum, tablet, notebook e desktop.

## O que continua garantido, sem alteração

- **Nenhuma cor de indicador de negócio foi alterada.** Verde (saudável), Amarelo (atenção), Vermelho (crítico) continuam exatamente iguais — confirmado por teste automático antes de considerar esta etapa concluída.
- **A logo do Lyceum não foi alterada, recolorida ou distorcida** — é usada exatamente como fornecida.
- **Nenhuma funcionalidade, dado ou regra de negócio foi tocada.**

## Limitações conhecidas

- Os ícones do sistema não foram revisados nesta etapa, por decisão explícita: só seriam alterados se causassem algum problema técnico, e não encontramos nenhum. Uma padronização visual dos ícones fica para uma etapa futura de Design System.
- Corrigimos os três problemas de responsividade já identificados. Uma auditoria futura mais ampla, cobrindo todas as telas e componentes, pode encontrar outros pontos a melhorar.

## Próximos passos

- Retomar a Sprint do Cliente 360°, que está com o plano já aprovado e aguardando esta etapa de identidade visual ser concluída.

---

*Farol v0.9.5 — Identidade Visual Lyceum, Etapa 2.*
