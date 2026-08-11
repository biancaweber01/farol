# Release Notes — Farol v0.9.0

**Sprint: Central de Informações do Cliente — enriquecimento de cadastro e qualidade de dados**

Esta versão aprofunda a Central de Informações do Cliente introduzida na v0.8.0, com novos campos de cadastro, reconhecimento automático desses campos na importação de planilhas, e um Resumo Executivo que consolida tudo em um único lugar.

---

## Novidades

### Novos campos na Central de Informações
- **Nome Curto**: uma versão compacta do nome do cliente, útil em espaços reduzidos (gráficos, notificações) — diferente do Nome de Exibição já usado em toda a interface e da Sigla.
- **UF agora é uma lista de seleção** com as 27 unidades federativas do Brasil, em vez de um campo de texto livre — elimina erros de digitação.
- **Próxima Renovação**: novo campo no bloco de Contrato, para registrar quando a renovação está prevista, mesmo que seja diferente da data de fim de vigência atual.

### Importação reconhece os novos campos automaticamente
- A importação de planilha agora identifica automaticamente colunas de Cidade, UF, Modelo (Cloud/On Premise), Quantidade de Alunos, Status e Datas de Contrato, e Serviços/Soluções Contratados.
- **Reconhece variações comuns de nome de coluna**: por exemplo, uma coluna chamada "Município" é entendida como Cidade, "Ambiente" como Modelo, e "Qtd Alunos" como Quantidade de Alunos — sem precisar renomear nada na planilha de origem.
- **Serviços e soluções contratados** podem vir na planilha como texto (ex: "Sustentação, Banco de Horas") — o sistema resolve automaticamente para os itens já cadastrados no Catálogo de Soluções, sem nunca criar um item novo durante a importação.

### Resumo Executivo consolidado
A aba "Resumo" da Página do Cliente agora reúne, em um único lugar, sem precisar navegar por outras abas:
- Informações comerciais resumidas (modelo, contrato, serviços, soluções).
- Sinais de risco ativos.
- As anotações mais recentes.
- Última visita e última reunião.
- Próximos compromissos, planos abertos e SACs em aberto.

## Correções

Durante a revisão de qualidade desta sprint, dois problemas reais e anteriores a ela foram encontrados e corrigidos:

- **Menu de navegação em telas pequenas (tablet/celular) não funcionava.** O botão para abrir o menu existia visualmente, mas não fazia nada ao ser clicado — a navegação ficava inacessível em qualquer tela com menos de 900 pixels de largura. Corrigido: o botão agora abre e fecha o menu corretamente, com fechamento automático ao navegar para outra tela.
- **Ambiguidade na importação entre "Modelo de Atendimento" e o novo campo "Modelo".** Uma planilha com a coluna "Modelo de Atendimento" podia, por engano, também preencher o novo campo de Modelo (Cloud/On Premise). Corrigido para que os dois campos nunca mais competam pela mesma coluna.

## Limitações conhecidas

- **O campo Nome Curto ainda não aparece em nenhuma outra tela** além do formulário de edição e do card de leitura na Central de Informações — é um campo pronto para uso futuro, mas sem outro lugar que o exiba ainda.
- **O reconhecimento de nomes de serviço/solução na importação exige que a grafia seja exatamente igual** (sem diferenciar maiúsculas/minúsculas e acentos, mas sem tolerância a erros de digitação maiores). Se o nome estiver muito diferente do cadastrado no Catálogo, ele não será reconhecido.
- **Nenhum dashboard novo, indicador agregado, ou inteligência automática foi criado sobre os campos desta sprint** — isso foi uma decisão explícita de escopo, não uma limitação técnica.
- Todas as limitações registradas nas versões anteriores continuam válidas — consulte `CHANGELOG.md` e `ROADMAP.md` para o histórico completo.

## Próximos passos

- O módulo de Oportunidades CS, inicialmente planejado para esta posição do roadmap, foi remarcado para uma versão futura (v0.15.0), depois de outras evoluções já planejadas.
- Avaliar, com uso real, se o campo Nome Curto deveria passar a aparecer em mais lugares do sistema.
- Considerar popular o Catálogo de Soluções com o conjunto completo de macrofuncionalidades, plugins e add-ons reais, para que a importação tenha mais itens para reconhecer automaticamente.

---

*Farol v0.9.0 — Sprint Central de Informações do Cliente.*
