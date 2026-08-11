# Release Notes — Farol v0.9.6

**Sprint: Refinamento Visual, Etapa 3 — hierarquia, contraste e peso visual**

Esta versão faz o Farol parecer, de fato, um produto profissional pronto para ser apresentado — não apenas uma aplicação com as cores certas.

---

## Contexto

Depois da v0.9.5, você avaliou que a implementação estava tecnicamente correta, mas visualmente ainda não parecia um produto de verdade. Fizemos uma auditoria olhando a interface como quem vai mostrá-la para outra pessoa — capturando as telas em alta resolução e avaliando hierarquia, contraste e peso visual, não apenas confirmando que as cores estavam certas. Encontramos 7 pontos reais de melhoria, nenhum deles sobre cor — todos sobre como os elementos se organizam entre si.

## Novidades

### Indicadores principais em destaque
No Dashboard e no Dashboard Executivo, os indicadores mais importantes (Receita da Carteira, Clientes Estratégicos, Clientes Críticos, entre outros) agora se destacam visualmente dos demais — um detalhe discreto de borda e um número ligeiramente maior, sem exagero. A escolha de quais indicadores destacar não foi arbitrária: usamos exatamente os que a própria estrutura da tela já tratava como prioritários.

### Barra superior com presença real
A barra de navegação superior, que antes praticamente se misturava com o fundo da tela, agora tem uma leve sombra que a torna um elemento visual de verdade.

### Central de Informações mais legível
Os cartões de informação do cliente (Dados Gerais, Modelo, Contrato, Serviços) agora se destacam claramente como seções de leitura, em vez de parecerem campos de formulário cinzentos.

### Tabelas mais fáceis de ler
O cabeçalho das tabelas (como a Visão da Carteira) ganhou mais contraste, e as linhas passaram a alternar uma cor de fundo sutil — facilita muito a leitura quando há muitos clientes na lista.

### Composição da marca mais elegante
O logo do Lyceum e o nome "Farol" na barra lateral agora têm um espaçamento pensado como uma composição única, com uma linha divisória sutil que separa a marca do menu de navegação abaixo.

## O que continua garantido, sem alteração

- **Nenhuma cor de status foi tocada.** Verde, Amarelo, Vermelho e Crítico continuam exatamente iguais.
- **Nenhuma cor de marca foi alterada** — o azul e o amarelo institucionais do Lyceum permanecem os mesmos das etapas anteriores.
- **Nenhum dado, funcionalidade ou regra de negócio foi alterado.**
- **A responsividade corrigida na etapa anterior continua funcionando** — testamos de novo nos mesmos 5 tamanhos de tela.
- **Nada foi exagerado** — sem gradientes decorativos, sem efeitos de vidro, sem animações novas, sem sombras fortes.

## Uma descoberta durante a implementação

O plano previa alterar a cor dos cards de "O que mudou" (na tela Meu Dia) para refletir a urgência real de cada aviso. Ao investigar o código antes de fazer essa mudança, descobrimos que essa lógica **já existia** — cada card já muda de cor conforme a severidade real do evento. O que parecia "sempre amarelo" na avaliação anterior era apenas porque os dados de teste usados tinham todos a mesma urgência. Não fizemos nenhuma alteração nesse ponto, para não refazer algo que já estava funcionando corretamente.

## Limitações conhecidas

- A tela "Minha Carteira" não recebeu o mesmo destaque de indicadores principais que o Dashboard — ela não tem, na sua estrutura atual, um grupo de indicadores que se destaque claramente dos demais como "o mais importante", e preferimos manter os indicadores visualmente consistentes ali em vez de decidir isso sem uma base real.
- Todas as limitações registradas nas versões anteriores continuam válidas.

## Próximos passos

- Retomar a Sprint do Cliente 360°, agora com a identidade visual do Farol madura e consolidada em três etapas.

---

*Farol v0.9.6 — Refinamento Visual, Etapa 3.*
