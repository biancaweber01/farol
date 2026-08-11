# Checklist de Testes — Farol v0.5.0 Preview

Roteiro de validação funcional para uso antes de qualquer demonstração ou entrega. Marque cada item conforme for testando. Se algo falhar, anote o comportamento observado antes de continuar.

---

## 1. Abertura e identidade

- [ ] Abrir `index.html` carrega a aplicação sem erros (nenhuma tela branca, nenhum aviso no console do navegador).
- [ ] A barra lateral mostra o nome "Farol" e o subtítulo "Central de Gestão Customer Success".
- [ ] O rodapé da barra lateral mostra "Farol v0.5.0 Preview".
- [ ] O título da aba do navegador mostra "Farol · Central de Gestão Customer Success".
- [ ] Alternar entre modo claro e modo escuro funciona e o texto permanece legível em ambos.

## 2. Navegação

- [ ] Todos os itens do menu lateral abrem a tela correspondente sem erro: Minha Carteira, Dashboard, Dashboard Executivo, Carteira, Agenda, Visitas, Timeline, Plano de Ação, SACs, Farol da Carteira, Health Score, Insights, Relatórios, Importar, Configurações.
- [ ] Todos os ícones do menu lateral aparecem corretamente (nenhum espaço vazio no lugar de um ícone).
- [ ] A busca global (canto superior, ou `Ctrl+K`) encontra um cliente pelo nome e leva à página dele.

## 3. Minha Carteira e Dashboards

- [ ] Minha Carteira mostra a saudação com o nome do usuário atual e os indicadores do dia.
- [ ] Dashboard mostra todos os KPIs (total de clientes, receita, ticket médio, etc.) com números coerentes.
- [ ] Os gráficos de Distribuição do Farol e Distribuição do Health Score renderizam corretamente.
- [ ] Dashboard Executivo mostra a evolução mensal do farol e os rankings de maiores clientes e maiores riscos.

## 4. Visão da Carteira

- [ ] A tabela carrega todos os clientes.
- [ ] Buscar por nome de cliente filtra a tabela corretamente.
- [ ] Ordenar por uma coluna (ex: Valor Mensal) funciona ao clicar no cabeçalho.
- [ ] Abrir o menu de Filtros e aplicar um filtro (ex: Farol = Vermelho) funciona.
- [ ] Abrir o menu de Colunas e ocultar/mostrar uma coluna funciona.
- [ ] Exportar para CSV gera um arquivo baixável.
- [ ] Exportar para Excel gera um arquivo baixável.
- [ ] O botão "Novo Cliente" abre o formulário, salva corretamente e leva à página do cliente criado.
- [ ] Clicar em qualquer linha da tabela abre a página daquele cliente.

## 5. Página do Cliente

Escolher um cliente qualquer e verificar cada aba:

- [ ] **Resumo**: mostra descrição do cenário, insights automáticos e a tabela de evolução mensal.
- [ ] **Timeline**: mostra os eventos em ordem cronológica.
- [ ] **Visitas**: é possível registrar uma nova visita; ela aparece na lista imediatamente.
- [ ] **Plano de Ação**: é possível criar um novo plano; ele aparece na lista imediatamente; é possível adicionar um comentário a um plano existente.
- [ ] **SACs**: é possível abrir um novo SAC; ele aparece na lista imediatamente.
- [ ] **Anotações**: é possível registrar uma anotação; ela aparece na lista imediatamente.
- [ ] **Documentos**: é possível registrar um documento (nome + link); ele aparece na lista imediatamente.
- [ ] **Histórico**: mostra o registro de auditoria de alterações do cliente.
- [ ] **Indicadores**: mostra o gráfico de radar da composição do Health Score e o gráfico de evolução.
- [ ] O botão "✨ Analisar Cliente" abre a análise com resumo executivo, pontos positivos/críticos e sugestões.
- [ ] O botão "Editar cadastro" permite alterar dados do cliente e salva corretamente.

## 6. Agenda

- [ ] As abas "Hoje", "Esta semana", "Este mês", "Próximas ações" e "Clientes vencidos/atrasados" abrem sem erro.
- [ ] Uma visita futura registrada aparece corretamente na aba correspondente.

## 7. Visitas, Plano de Ação e SACs (telas globais)

- [ ] Cada uma das três telas mostra a lista consolidada de todos os clientes.
- [ ] O botão "Novo/Nova" de cada tela abre o seletor de cliente, depois o formulário, e o registro criado aparece na lista imediatamente (sem precisar recarregar a página).
- [ ] Quando não há nenhum registro, a tela mostra apenas a mensagem de estado vazio (sem cabeçalho de tabela vazio acima).

## 8. Farol da Carteira

- [ ] O gráfico de evolução mensal do farol aparece corretamente.
- [ ] A tabela comparativa mês a mês mostra o farol de cada cliente em cada período.
- [ ] Buscar por cliente e filtrar por tendência (melhorou/piorou/estável) funciona.

## 9. Health Score

- [ ] O ranking completo de clientes aparece, ordenado do menor para o maior score.
- [ ] Clicar num cliente do ranking leva à aba de Indicadores daquele cliente.
- [ ] O botão "Ver pesos" leva à tela de Configurações correspondente.

## 10. Insights

- [ ] Os cards de insight aparecem sem repetir o nome do cliente duas vezes.
- [ ] Filtrar por severidade (Alta, Média, Positivos) funciona.
- [ ] Clicar num card leva à página do cliente correspondente.

## 11. Relatórios

- [ ] Cada um dos 12 relatórios disponíveis gera um resultado ao ser clicado.
- [ ] O botão de exportar CSV de um relatório gerado funciona.

## 12. Importação

- [ ] Selecionar um arquivo `.xlsx` mostra o nome do arquivo e um preview com a contagem de clientes reconhecidos automaticamente, novos e em conflito.
- [ ] Processar uma importação sem conflitos gera o resumo final corretamente (atualizados, novos, conflitos, resolvidos, pendentes).
- [ ] Se houver conflito de identificação de cliente, a tela de comparação lado a lado aparece antes de qualquer gravação.
- [ ] Ao final da importação, o histórico de importações é atualizado com o novo registro.
- [ ] **Verificar explicitamente que nenhum cliente foi duplicado** após a importação (comparar o total de clientes antes e depois).

## 13. Configurações

- [ ] **Pesos do Health Score**: ajustar um peso e salvar funciona; o botão "Restaurar padrão" funciona.
- [ ] **Categorias e Domínios**: adicionar e remover um item de qualquer lista funciona.
- [ ] **Aliases de Clientes**: registrar um alias manualmente funciona e ele aparece na lista.
- [ ] **Usuário**: alterar o nome do usuário atual reflete na saudação de "Minha Carteira".
- [ ] **Dados e Backup**: exportar backup gera um arquivo `.json` baixável; selecionar um arquivo para restaurar mostra o nome do arquivo; restaurar backup funciona; "Restaurar dados originais da planilha" funciona (com confirmação antes de executar).
- [ ] **Sobre**: mostra o nome, subtítulo, versão e contagem de clientes corretamente.

## 14. Verificação visual geral

- [ ] Nenhuma aba do sistema mostra bordas indesejadas ao redor dos botões de navegação por abas.
- [ ] Todos os textos estão em português, sem termos técnicos em inglês visíveis ao usuário final (exceto nomes próprios de tecnologia, quando aplicável).
- [ ] O modo escuro mantém contraste e legibilidade em todas as telas visitadas neste checklist.
- [ ] Redimensionar a janela do navegador não quebra o layout de forma grave nas telas principais.

---

**Responsável pelo teste:** _______________________
**Data do teste:** _______________________
**Resultado geral:** ⬜ Aprovado ⬜ Aprovado com observações ⬜ Reprovado

**Observações:**
