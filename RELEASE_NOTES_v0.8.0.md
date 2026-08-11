# Release Notes — Farol v0.8.0

**Sprint: Evolução da Página do Cliente (Central de Informações)**

Esta versão transforma a Página do Cliente na principal fonte de consulta do Customer Success, reunindo em um só lugar as informações que hoje exigiriam consultar planilhas externas: dados gerais, modelo de implantação, licenciamento, contrato e soluções contratadas.

---

## Novidades

### Central de Informações
- **Nova seção na Página do Cliente**, entre o cabeçalho e as abas, com 5 cards:
  - **Informações Gerais**: nome oficial, nome de exibição, sigla, cidade/UF, segmento, porte e status.
  - **Modelo & Licenciamento**: Cloud ou On Premise, e a quantidade de alunos contratados.
  - **Contrato**: status (Ativo, Em Renovação, Renovado, Encerrando, Encerrado), vigência e observações — apenas para dar contexto ao CS, sem substituir o CRM ou o ERP.
  - **Serviços Contratados**: Sustentação, Banco de Horas, Apoio Operação (ou outros que vierem a ser cadastrados).
  - **Soluções Contratadas**: Macrofuncionalidades, Plugins e Add-ons, agrupados por categoria.
- **Dois botões de edição dedicados**: "Editar informações" (dados gerais, modelo, licenciamento e contrato) e "Gerenciar soluções" (serviços e soluções contratadas) — mantendo cada modal focado e a leitura rápida.

### Catálogo de Soluções
- **Nova aba em Configurações**: cadastre, ative, desative e categorize serviços e soluções (Serviço, Macrofuncionalidade, Plugin, Add-on).
- **Toda solução cadastrada fica disponível automaticamente** na Página de qualquer cliente, sem precisar de nenhuma alteração no sistema.

### Onde as novas informações aparecem
- **Timeline**: sempre que informações comerciais, contrato ou soluções contratadas são atualizadas, um evento aparece automaticamente na linha do tempo do cliente.
- **Dashboard Executivo**: nova seção "Informações Comerciais" com indicadores de Cloud x On Premise, total de alunos contratados, contratos em renovação, contratos vencendo nos próximos 90 dias, e quantos clientes têm cada um dos serviços — além de gráficos de distribuição.

## Melhorias

- Correção de um problema visual nos cards da Central de Informações: cards com pouco conteúdo não se estiram mais artificialmente ao lado de cards com texto mais longo (como observações de contrato).

## Limitações conhecidas

- **A identificação automática de oportunidades comerciais ainda não existe.** Esta versão prepara toda a estrutura de dados necessária (modelo de implantação, serviços contratados, soluções contratadas, status de contrato, licenciamento) — mas nenhuma lógica de detecção de oportunidade foi implementada ainda. Está planejada para a próxima sprint (Oportunidades CS).
- **Não há um relatório dedicado aos indicadores comerciais** — os números aparecem no Dashboard Executivo, mas não há uma tela de relatório exportável específica para eles ainda.
- **Remover uma solução do catálogo não desfaz o vínculo de clientes que já a possuem contratada** — isso é intencional, para preservar o histórico de "o cliente teve isso contratado" mesmo que a solução deixe de ser oferecida.
- Todas as limitações registradas nas versões anteriores continuam válidas — consulte `CHANGELOG.md` e `ROADMAP.md` para o histórico completo.

## Próximos passos

- Iniciar a sprint de Oportunidades CS, aproveitando a estrutura de dados já preparada nesta versão.
- Avaliar, com uso real, se vale criar um relatório dedicado aos indicadores comerciais.
- Popular o Catálogo de Soluções com o conjunto real de macrofuncionalidades, plugins e add-ons oferecidos, além dos 3 serviços já cadastrados por padrão.

---

*Farol v0.8.0 — Sprint Evolução da Página do Cliente.*
