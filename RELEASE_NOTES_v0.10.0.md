# Release Notes — Farol v0.10.0

**Sprint: Sinais de Risco**

Esta versão adiciona um módulo completo de **Sinais de Risco** ao Farol: registros estruturados de fatos percebidos pelo Customer Success durante o relacionamento com o cliente, que merecem acompanhamento até serem resolvidos.

---

## Novidades

### Módulo de Sinais de Risco
- **Nova tela "Sinais de Risco"** no menu principal, com visão consolidada de todos os sinais ativos da carteira, KPIs (sinais críticos, sinais ativos, em acompanhamento, resolvidos) e tabela completa.
- **Registro de sinais por categoria e tipo**: Comercial, Relacionamento, Engajamento, Operacional ou Outro — cada categoria com uma lista de tipos específicos (ex: "Cliente solicitou cancelamento", "Cliente demonstrou insatisfação", "Cliente não responde aos contatos"). Ao escolher "Outro", a descrição passa a ser obrigatória.
- **Quatro níveis de gravidade** (Baixa, Média, Alta, Crítica) e **ciclo de vida completo**: Identificado → Em acompanhamento → Resolvido ou Encerrado sem ação. Toda mudança de gravidade ou status é registrada no histórico do cliente, para nunca perder o rastro do que aconteceu.
- **Vínculo opcional com plano de ação**: um sinal de risco pode ser associado a um plano de ação já existente no cliente.
- **Data de revisão prevista**: defina quando revisitar um sinal em acompanhamento; revisões vencidas aparecem destacadas na Agenda.

### Onde os Sinais de Risco aparecem
- **Página do Cliente**: nova aba "Sinais de Risco" com contador; destaque visual no topo do perfil sempre que houver sinal ativo, mostrando a gravidade mais alta.
- **Visão da Carteira**: nova coluna e um indicador visual (🔴 crítico, 🟠 alto, 🟡 médio, ⚪ baixo) ao lado do nome do cliente, para identificar risco à primeira vista.
- **Busca global**: o mesmo indicador aparece nos resultados da busca.
- **Timeline**: novo sinal, mudança de gravidade/status e encerramento aparecem automaticamente na linha do tempo do cliente.
- **Meu Dia**: sinais de risco recém-identificados ou críticos em aberto aparecem no feed com prioridade máxima, junto com ações rápidas (abrir cliente, registrar visita).
- **Dashboard**: nova seção com indicadores gerais (clientes com sinal ativo, sinais críticos, tempo médio de resolução) e gráficos por categoria e gravidade.
- **Dashboard Executivo**: indicadores voltados à liderança, incluindo a receita mensal associada a clientes com sinal de risco ativo.
- **Insights**: os padrões mais relevantes (múltiplos sinais ativos, cliente estratégico em risco, sinal sem plano de ação, risco comercial sem visita recente) agora geram alertas automáticos, junto aos insights que já existiam.
- **Agenda**: nova aba "Revisão de riscos", com sinais cuja data de revisão já passou.

## Melhorias

- O Feed Inteligente ("O que mudou" em Meu Dia) agora ordena eventos também pela gravidade real, não só pelo tipo — um sinal crítico aparece antes de um sinal de baixa gravidade dentro da mesma categoria de prioridade.

## Limitações conhecidas

- **Este módulo não está integrado com Oportunidades Comerciais.** O Farol ainda não tem um módulo de Oportunidades — por isso, o cruzamento "cliente com risco e oportunidade comercial simultaneamente" não está disponível nesta versão. Está planejado e documentado no `ROADMAP.md` para quando esse módulo existir.
- **O "tempo médio de resolução" exibido nos dashboards é uma aproximação.** Ele é calculado a partir da data de criação do sinal até hoje, para sinais já marcados como resolvidos — não a partir de um registro exato de "quando foi resolvido". Na prática, isso é preciso o suficiente para acompanhamento gerencial, mas não deve ser usado como métrica de auditoria formal.
- **Não há filtro rápido de "possui sinal de risco ativo" na Visão da Carteira** — o indicador visual e a coluna existem, mas para filtrar seria necessário usar a busca. Um filtro dedicado pode ser adicionado numa versão futura, se for útil no dia a dia.
- Todas as limitações registradas nas versões anteriores (v0.5.0, correção de duplicação de clientes, "Meu Dia") continuam válidas e não foram alteradas nesta sprint — consulte `CHANGELOG.md` e `ROADMAP.md` para o histórico completo.

## Próximos passos

- Validação em uso real pela equipe de Customer Success.
- Avaliar, com base no uso real, se um filtro de "sinal de risco ativo" na Carteira e/ou um timestamp explícito de resolução do sinal fazem falta.
- Retomar o planejamento do módulo de Oportunidades Comerciais, hoje registrado apenas como dependência futura.

---

*Farol v0.10.0 — Sprint Sinais de Risco.*
