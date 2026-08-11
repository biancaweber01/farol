/* ==========================================================================
   dashboard.js — Minha Carteira, Dashboard Executivo (operacional) e
                  Dashboard Executivo para Diretoria
   ========================================================================== */

const Dashboard = (() => {

  let charts = {};

  function destroyCharts() {
    Object.values(charts).forEach(c => c && c.destroy());
    charts = {};
  }

  function clientesAtivos() {
    return Storage.getClientes().filter(c => c.cadastro.ativo);
  }

  function ultimoFarolDe(c) {
    const s = Storage.getUltimoSnapshot(c);
    return s ? s.farol : null;
  }

  /* ==========================================================================
     MEU DIA — tela inicial: resumo do dia + feed inteligente do que mudou
     ==========================================================================
     Consome exclusivamente FeedService (gerarResumoDoDia / gerarFeed) — toda
     a lógica de detecção, agrupamento e priorização de eventos vive lá.
     Esta função só renderiza o que o Service devolve e liga as ações
     rápidas de cada card às telas/modais já existentes.
     ========================================================================== */

  function saudacaoPorHorario() {
    const hora = new Date().getHours();
    if (hora < 12) return 'Bom dia';
    if (hora < 18) return 'Boa tarde';
    return 'Boa noite';
  }

  function renderMeuDia(root) {
    destroyCharts();
    const config = Storage.getConfig();
    const usuario = config.usuarioAtual;
    const primeiroNome = usuario.split(' ')[0];

    const resumo = FeedService.gerarResumoDoDia(usuario);
    const desdeAnterior = Storage.getUltimoAcessoFeed();
    const feed = FeedService.gerarFeed(usuario, { desde: desdeAnterior });

    const itensResumo = [
      { icone: '📅', label: 'visita(s) agendada(s) hoje', valor: resumo.visitasAgendadasHoje },
      { icone: '⚠', label: 'SAC(s) crítico(s) aguardando retorno', valor: resumo.sacsCriticos },
      { icone: '🔴', label: 'cliente(s) em situação crítica', valor: resumo.clientesCriticos },
      { icone: '📨', label: 'cliente(s) sem contato há mais de 45 dias', valor: resumo.semContato45 },
      { icone: '📝', label: 'plano(s) de ação com prazo vencido', valor: resumo.planosVencidos },
    ].filter(i => i.valor > 0);

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1>${saudacaoPorHorario()}, ${Utils.escapeHtml(primeiroNome)} 👋</h1>
          <div class="page-subtitle">${Utils.formatDate(new Date(), { weekday: true })}</div>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-secondary" id="btn-meudia-agenda"><i class="fa-solid fa-calendar-days"></i> Ver agenda</button>
          <button class="btn btn-secondary" id="btn-meudia-carteira"><i class="fa-solid fa-table-list"></i> Minha Carteira</button>
        </div>
      </div>

      <div class="card mb-4 card-resumo-dia-hero" id="card-resumo-dia">
        <div class="card-title mb-2">Hoje você possui</div>
        ${itensResumo.length ? `
          <div class="resumo-dia-lista">
            ${itensResumo.map(i => `<div class="resumo-dia-item"><span class="resumo-dia-icone">${i.icone}</span><span><strong>${i.valor}</strong> ${Utils.escapeHtml(i.label)}</span></div>`).join('')}
          </div>
        ` : `<div class="text-sm text-muted" style="padding:6px 0;">Nenhuma pendência urgente por aqui. Bom trabalho! 🎉</div>`}
      </div>

      <div class="flex items-center justify-between mb-3">
        <div>
          <div class="card-title" style="margin-bottom:2px;">O que mudou</div>
          <div class="text-xs text-muted">${desdeAnterior ? `Desde seu último acesso, em ${Utils.formatDate(desdeAnterior, { withTime: true })}` : 'Primeiro acesso registrado — mostrando apenas pendências atuais'}</div>
        </div>
        ${feed.totalDetectado > feed.eventos.length ? `<span class="badge badge-outline">+${feed.totalDetectado - feed.eventos.length} eventos não exibidos</span>` : ''}
      </div>

      <div id="feed-meudia">
        ${feed.eventos.length ? feed.eventos.map(evt => feedEventoHtml(evt)).join('') : `
          <div class="card"><div class="empty-state"><i class="fa-solid fa-circle-check"></i><h4>Tudo tranquilo por aqui</h4><p>Nenhuma novidade relevante desde seu último acesso.</p></div></div>
        `}
      </div>
    `;

    bindGotoCliente(root);
    bindAcoesRapidasFeed(root);
    Utils.qs('#btn-meudia-agenda')?.addEventListener('click', () => App.navigate('agenda'));
    Utils.qs('#btn-meudia-carteira')?.addEventListener('click', () => App.navigate('minha-carteira'));

    // Marca "agora" como último acesso só depois de já ter lido o valor
    // anterior acima — garante que o feed mostrado reflita a janela desde
    // a visita passada, não desde este exato instante.
    FeedService.registrarAcesso();
  }

  const SEVERIDADE_COR = {
    critica: 'var(--critico)',
    alta: 'var(--vermelho)',
    media: 'var(--amarelo)',
    baixa: 'var(--text-faint)',
    positiva: 'var(--verde)',
  };

  const SEVERIDADE_ICONE = {
    critica: 'fa-fire',
    alta: 'fa-triangle-exclamation',
    media: 'fa-circle-exclamation',
    baixa: 'fa-circle-info',
    positiva: 'fa-circle-check',
  };

  const ACAO_LABEL = {
    abrir_cliente: { label: 'Abrir cliente', icon: 'fa-arrow-right' },
    registrar_visita: { label: 'Registrar visita', icon: 'fa-person-walking-arrow-right' },
    criar_plano: { label: 'Criar plano', icon: 'fa-list-check' },
    registrar_anotacao: { label: 'Registrar anotação', icon: 'fa-note-sticky' },
  };

  function feedEventoHtml(evt) {
    const cor = SEVERIDADE_COR[evt.severidade] || 'var(--text-faint)';
    const icone = SEVERIDADE_ICONE[evt.severidade] || 'fa-circle-info';
    const acoes = FeedService.acoesRapidasDoEvento(evt.tipo);
    return `
      <div class="card mb-3 severity-${evt.severidade === 'critica' ? 'alta' : evt.severidade}">
        <div class="flex items-start gap-3">
          <i class="fa-solid ${icone}" style="margin-top:2px;font-size:15px;color:${cor}"></i>
          <div style="flex:1;min-width:0;">
            <div class="flex items-center gap-2" style="flex-wrap:wrap;">
              <span class="font-semibold text-sm">${Utils.escapeHtml(evt.texto)}</span>
              ${evt.ocorrencias > 1 ? `<span class="badge badge-outline">${evt.ocorrencias}x</span>` : ''}
            </div>
            ${evt.detalhe ? `<div class="text-sm text-muted mt-1">${Utils.escapeHtml(evt.detalhe)}</div>` : ''}
            <div class="text-xs text-faint mt-1">${Utils.formatDate(evt.data, { withTime: true })}</div>
            ${acoes.length ? `
              <div class="flex gap-2 mt-2" style="flex-wrap:wrap;">
                ${acoes.map(a => `<button class="btn btn-secondary btn-sm" data-acao-feed="${a}" data-cliente-feed="${evt.clienteId || ''}"><i class="fa-solid ${ACAO_LABEL[a].icon}"></i> ${ACAO_LABEL[a].label}</button>`).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function bindAcoesRapidasFeed(root) {
    Utils.qsa('[data-acao-feed]', root).forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const acao = btn.dataset.acaoFeed;
        const clienteId = btn.dataset.clienteFeed;
        const cliente = clienteId ? Storage.getClienteById(clienteId) : null;
        if (acao === 'abrir_cliente' && cliente) App.goToCliente(cliente.cadastro.id);
        else if (acao === 'registrar_visita' && cliente) Visitas.abrirModalVisita(cliente);
        else if (acao === 'criar_plano' && cliente) Planos.abrirModalPlano(cliente);
        else if (acao === 'registrar_anotacao' && cliente) App.goToCliente(cliente.cadastro.id, 'anotacoes');
      });
    });
  }

  /* ==========================================================================
     MINHA CARTEIRA — painel pessoal de tarefas do CS logado
     ========================================================================== */

  function renderMinhaCarteira(root) {
    destroyCharts();
    const config = Storage.getConfig();
    const usuario = config.usuarioAtual;
    const todos = clientesAtivos();
    // "Minha carteira" = clientes onde o usuário é responsável CS OU gerente de contas
    const meus = todos.filter(c => c.cadastro.responsavelCS === usuario || c.cadastro.gerenteContas === usuario);
    const base = meus.length ? meus : todos; // fallback: se ninguém bater, mostra tudo (evita tela vazia)

    const criticos = base.filter(c => ultimoFarolDe(c) === 'Crítico');
    const atencao = base.filter(c => ['Amarelo', 'Vermelho'].includes(ultimoFarolDe(c)));
    const hoje = Utils.formatDateISO(new Date());
    const visitasHoje = [];
    base.forEach(c => (c.visitas || []).forEach(v => { if (v.data === hoje) visitasHoje.push({ c, v }); }));
    const planosVencidos = [];
    base.forEach(c => (c.planos || []).forEach(p => { if (p.status !== 'Concluído' && p.prazo && Utils.daysBetween(p.prazo) > 0) planosVencidos.push({ c, p }); }));
    const semContato45 = base.filter(c => {
      const dias = Insights.diasSemContato(c);
      return dias !== null && dias > 45;
    });
    const estrategicosSemVisita = base.filter(c => c.cadastro.segmento === 'Estratégico' && Insights.diasSemVisita(c) === null);

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Olá, ${Utils.escapeHtml(usuario.split(' ')[0])} 👋</h1>
          <div class="page-subtitle">${meus.length ? `Aqui está o resumo da sua carteira hoje, ${Utils.formatDate(new Date(), { weekday: true })}.` : `Nenhum cliente vinculado a "${usuario}" — exibindo visão geral da carteira.`}</div>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-secondary" id="btn-ir-agenda"><i class="fa-solid fa-calendar-days"></i> Ver agenda</button>
        </div>
      </div>

      <div class="kpi-grid">
        ${miniKpi('Clientes críticos', criticos.length, 'fa-solid fa-triangle-exclamation', 'var(--critico)', () => App.navigate('carteira'))}
        ${miniKpi('Em atenção', atencao.length, 'fa-solid fa-circle-exclamation', 'var(--amarelo)')}
        ${miniKpi('Visitas hoje', visitasHoje.length, 'fa-solid fa-calendar-day', 'var(--primary)')}
        ${miniKpi('Planos vencidos', planosVencidos.length, 'fa-solid fa-list-check', 'var(--vermelho)')}
        ${miniKpi('Sem contato 45+ dias', semContato45.length, 'fa-solid fa-comment-slash', 'var(--text-faint)')}
        ${miniKpi('Estratégicos sem visita', estrategicosSemVisita.length, 'fa-solid fa-star', 'var(--primary)')}
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">🔴 Clientes que exigem atenção agora</div>
          <div class="card-subtitle mb-3">Farol crítico ou vermelho na sua carteira</div>
          ${listaClientesMini(criticos.concat(base.filter(c => ultimoFarolDe(c) === 'Vermelho')).slice(0, 8))}
        </div>
        <div class="card">
          <div class="card-title">📋 Planos de ação vencidos</div>
          <div class="card-subtitle mb-3">Precisam de atualização de prazo ou status</div>
          ${planosVencidos.length ? planosVencidos.slice(0, 8).map(({c, p}) => `
            <div class="list-item" style="cursor:pointer" data-goto="${c.cadastro.id}">
              <i class="fa-solid fa-circle-exclamation" style="color:var(--vermelho);margin-top:2px;"></i>
              <div style="flex:1;min-width:0;">
                <div class="font-semibold text-sm">${Utils.escapeHtml(p.titulo)}</div>
                <div class="text-xs text-muted">${Utils.escapeHtml(c.cadastro.nome)} · venceu em ${Utils.formatDate(p.prazo)}</div>
              </div>
            </div>
          `).join('') : emptyMini('Nenhum plano vencido. 🎉')}
        </div>
      </div>

      <div class="grid-2 mt-4">
        <div class="card">
          <div class="card-title">📨 Sem contato há mais de 45 dias</div>
          <div class="card-subtitle mb-3">Considere registrar uma anotação ou ligação</div>
          ${listaClientesMini(semContato45.slice(0, 8))}
        </div>
        <div class="card">
          <div class="card-title">🎯 Estratégicos sem visita registrada</div>
          <div class="card-subtitle mb-3">Clientes de alta influência sem histórico de visita</div>
          ${listaClientesMini(estrategicosSemVisita.slice(0, 8))}
        </div>
      </div>
    `;

    bindGotoCliente(root);
    Utils.qs('#btn-ir-agenda')?.addEventListener('click', () => App.navigate('agenda'));
  }

  function miniKpi(label, value, icon, color, onClick) {
    return `<div class="kpi-card" ${onClick ? 'style="cursor:pointer"' : ''}>
      <div class="kpi-label">${label}</div>
      <div class="kpi-value">${value}</div>
      <div class="kpi-icon" style="background:${color}18;color:${color}"><i class="${icon}"></i></div>
    </div>`;
  }

  function listaClientesMini(list) {
    if (!list.length) return emptyMini('Nada por aqui. Tudo tranquilo.');
    return list.map(c => {
      const snap = Storage.getUltimoSnapshot(c);
      return `<div class="list-item" style="cursor:pointer" data-goto="${c.cadastro.id}">
        <div class="avatar sm">${Utils.initials(c.cadastro.nome)}</div>
        <div style="flex:1;min-width:0;">
          <div class="font-semibold text-sm truncate-1">${Utils.escapeHtml(c.cadastro.nome)}</div>
          <div class="text-xs text-muted">${c.cadastro.gerenteContas || ''}</div>
        </div>
        ${snap ? Utils.farolBadge(snap.farol) : ''}
      </div>`;
    }).join('');
  }

  function emptyMini(msg) {
    return `<div class="text-sm text-muted" style="padding:16px 0;text-align:center;">${msg}</div>`;
  }

  function bindGotoCliente(root) {
    Utils.qsa('[data-goto]', root).forEach(el => {
      el.addEventListener('click', () => App.goToCliente(el.dataset.goto));
    });
  }

  /* ==========================================================================
     DASHBOARD (operacional / visão geral)
     ========================================================================== */

  function renderDashboard(root) {
    destroyCharts();
    const clientes = clientesAtivos();
    const totalClientes = clientes.length;
    const receitaMensal = clientes.reduce((a, c) => a + (c.cadastro.valorMensal || 0), 0);
    const receitaAnual = receitaMensal * 12;
    const ticketMedio = totalClientes ? receitaMensal / totalClientes : 0;
    const estrategicos = clientes.filter(c => c.cadastro.segmento === 'Estratégico').length;

    const faroisAtuais = clientes.map(c => ultimoFarolDe(c));
    const criticos = faroisAtuais.filter(f => f === 'Crítico').length;
    const emRisco = faroisAtuais.filter(f => f === 'Vermelho').length;
    const saudaveis = faroisAtuais.filter(f => f === 'Verde').length;

    const semVisita = clientes.filter(c => Insights.diasSemVisita(c) === null || Insights.diasSemVisita(c) > 120).length;
    const semContato = clientes.filter(c => Insights.diasSemContato(c) === null || Insights.diasSemContato(c) > 60).length;
    const semProximaAcao = clientes.filter(c => { const s = Storage.getUltimoSnapshot(c); return !s || !s.proximaAcao; }).length;
    const sacCritico = clientes.filter(c => Insights.sacsCriticosAbertos(c).length > 0).length;
    const planoAberto = clientes.filter(c => (c.planos || []).some(p => p.status !== 'Concluído')).length;

    const porGerente = groupCount(clientes, c => c.cadastro.gerenteContas || 'Não definido');
    const porResponsavel = groupCount(clientes, c => c.cadastro.responsavelCS || 'A definir');
    const distFarol = groupCount(clientes, c => ultimoFarolDe(c) || 'Não classificado');
    const scores = clientes.map(c => Health.calcular(c).score);
    const distHealth = { 'Crítico (0-25)': 0, 'Risco (26-50)': 0, 'Atenção (51-75)': 0, 'Saudável (76-100)': 0 };
    scores.forEach(s => {
      if (s <= 25) distHealth['Crítico (0-25)']++;
      else if (s <= 50) distHealth['Risco (26-50)']++;
      else if (s <= 75) distHealth['Atenção (51-75)']++;
      else distHealth['Saudável (76-100)']++;
    });

    const painelRisco = DashboardRiscoService.gerarPainel(clientes);

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Dashboard</h1><div class="page-subtitle">Visão geral da carteira · ${totalClientes} clientes ativos</div></div>
        <div class="page-header-actions">
          <button class="btn btn-secondary" onclick="window.print()"><i class="fa-solid fa-print"></i> Imprimir</button>
        </div>
      </div>

      <div class="kpi-section-title">Visão Geral da Carteira</div>
      <div class="kpi-grid">
        ${kpi('Total de Clientes', Utils.formatNumber(totalClientes), 'fa-solid fa-building', 'var(--primary)', true)}
        ${kpi('Receita Mensal', Utils.formatCurrencyCompact(receitaMensal), 'fa-solid fa-sack-dollar', 'var(--verde)', true)}
        ${kpi('Receita Anual', Utils.formatCurrencyCompact(receitaAnual), 'fa-solid fa-coins', 'var(--verde)', true)}
        ${kpi('Ticket Médio', Utils.formatCurrencyCompact(ticketMedio), 'fa-solid fa-chart-simple', 'var(--primary)', true)}
        ${kpi('Clientes Estratégicos', estrategicos, 'fa-solid fa-star', 'var(--primary)')}
        ${kpi('Clientes Saudáveis', saudaveis, 'fa-solid fa-heart', 'var(--verde)')}
        ${kpi('Clientes em Risco', emRisco, 'fa-solid fa-triangle-exclamation', 'var(--vermelho)')}
        ${kpi('Clientes Críticos', criticos, 'fa-solid fa-fire', 'var(--critico)')}
      </div>

      <div class="kpi-section-title">Alertas Operacionais</div>
      <div class="kpi-grid">
        ${kpi('Sem visita recente', semVisita, 'fa-solid fa-person-circle-xmark', 'var(--amarelo)')}
        ${kpi('Sem contato recente', semContato, 'fa-solid fa-comment-slash', 'var(--amarelo)')}
        ${kpi('Sem próxima ação', semProximaAcao, 'fa-solid fa-clipboard-question', 'var(--amarelo)')}
        ${kpi('Com SAC crítico', sacCritico, 'fa-solid fa-headset', 'var(--vermelho)')}
        ${kpi('Com plano de ação aberto', planoAberto, 'fa-solid fa-list-check', 'var(--primary)')}
      </div>

      <div class="kpi-section-title">Sinais de Risco</div>
      <div class="kpi-grid">
        ${kpi('Clientes com sinais ativos', painelRisco.totalClientesComSinalAtivo, 'fa-solid fa-triangle-exclamation', 'var(--vermelho)')}
        ${kpi('Sinais ativos', painelRisco.totalSinaisAtivos, 'fa-solid fa-bolt', 'var(--critico)')}
        ${kpi('Em acompanhamento', painelRisco.totalEmAcompanhamento, 'fa-solid fa-magnifying-glass', 'var(--amarelo)')}
        ${kpi('Resolvidos', painelRisco.totalResolvidos, 'fa-solid fa-circle-check', 'var(--verde)')}
        ${kpi('Tempo médio de resolução', painelRisco.tempoMedioResolucaoDias !== null ? `${painelRisco.tempoMedioResolucaoDias}d` : '—', 'fa-solid fa-clock', 'var(--primary)')}
      </div>

      <div class="grid-2">
        <div class="card"><div class="card-title mb-3">Distribuição do Farol</div><canvas id="chart-farol" height="220"></canvas></div>
        <div class="card"><div class="card-title mb-3">Distribuição do Health Score</div><canvas id="chart-health" height="220"></canvas></div>
      </div>

      <div class="grid-2 mt-4">
        <div class="card"><div class="card-title mb-3">Sinais de Risco por Categoria</div><canvas id="chart-risco-categoria" height="220"></canvas></div>
        <div class="card"><div class="card-title mb-3">Sinais de Risco por Gravidade</div><canvas id="chart-risco-gravidade" height="220"></canvas></div>
      </div>

      <div class="grid-2 mt-4">
        <div class="card"><div class="card-title mb-3">Clientes por Gerente de Contas</div><canvas id="chart-gerente" height="220"></canvas></div>
        <div class="card"><div class="card-title mb-3">Clientes por Responsável CS</div><canvas id="chart-responsavel" height="220"></canvas></div>
      </div>
    `;

    const textColor = getTextColor();
    charts.farol = new Chart(Utils.qs('#chart-farol'), {
      type: 'doughnut',
      data: {
        labels: Object.keys(distFarol),
        datasets: [{ data: Object.values(distFarol), backgroundColor: Object.keys(distFarol).map(f => (Utils.FAROL_COLORS[f] || {}).dot || '#94A3B8') }]
      },
      options: { plugins: { legend: { position: 'bottom', labels: { color: textColor } } } }
    });

    charts.health = new Chart(Utils.qs('#chart-health'), {
      type: 'bar',
      data: {
        labels: Object.keys(distHealth),
        datasets: [{ data: Object.values(distHealth), backgroundColor: ['#DC2626', '#EAB308', '#84CC16', '#16A34A'] }]
      },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: textColor } }, y: { ticks: { color: textColor }, beginAtZero: true } } }
    });

    charts.gerente = new Chart(Utils.qs('#chart-gerente'), {
      type: 'bar',
      data: { labels: Object.keys(porGerente), datasets: [{ data: Object.values(porGerente), backgroundColor: Utils.cssVar('--primary') }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { ticks: { color: textColor }, beginAtZero: true }, y: { ticks: { color: textColor } } } }
    });

    charts.responsavel = new Chart(Utils.qs('#chart-responsavel'), {
      type: 'bar',
      data: { labels: Object.keys(porResponsavel), datasets: [{ data: Object.values(porResponsavel), backgroundColor: 'rgba(5,44,101,0.55)' }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { ticks: { color: textColor }, beginAtZero: true }, y: { ticks: { color: textColor } } } }
    });

    const categoriasRisco = Object.keys(painelRisco.porCategoria);
    charts.riscoCategoria = new Chart(Utils.qs('#chart-risco-categoria'), {
      type: 'bar',
      data: { labels: categoriasRisco, datasets: [{ data: categoriasRisco.map(c => painelRisco.porCategoria[c]), backgroundColor: '#DC2626' }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: textColor } }, y: { ticks: { color: textColor }, beginAtZero: true } } }
    });

    charts.riscoGravidade = new Chart(Utils.qs('#chart-risco-gravidade'), {
      type: 'doughnut',
      data: {
        labels: Object.keys(painelRisco.porGravidade),
        datasets: [{ data: Object.values(painelRisco.porGravidade), backgroundColor: ['#F1F5F9', '#FEF9C3', '#FFEDD5', '#7F1D1D'] }]
      },
      options: { plugins: { legend: { position: 'bottom', labels: { color: textColor } } } }
    });
  }

  /* ==========================================================================
     DASHBOARD EXECUTIVO — tela para apresentação à diretoria
     ========================================================================== */

  function renderDashboardExecutivo(root) {
    destroyCharts();
    const clientes = clientesAtivos();
    const receitaMensal = clientes.reduce((a, c) => a + (c.cadastro.valorMensal || 0), 0);
    const estrategicos = clientes.filter(c => c.cadastro.segmento === 'Estratégico');
    const emRiscoAltoCritico = clientes.filter(c => {
      const s = Storage.getUltimoSnapshot(c);
      return s && (s.riscoChurn === 'Alto' || s.riscoChurn === 'Crítico');
    });
    const receitaEmRisco = emRiscoAltoCritico.reduce((a, c) => a + (c.cadastro.valorMensal || 0), 0);
    const clientesCriticos = clientes.filter(c => ultimoFarolDe(c) === 'Crítico' || ultimoFarolDe(c) === 'Vermelho');
    const semVisita = clientes.filter(c => Insights.diasSemVisita(c) === null || Insights.diasSemVisita(c) > 120);
    const semContato = clientes.filter(c => Insights.diasSemContato(c) === null || Insights.diasSemContato(c) > 60);

    const top10Risco = Insights.topMaiorRisco(10);
    const top10Faturamento = Insights.topMaiorFaturamento(10);
    const painelRisco = DashboardRiscoService.gerarPainel(clientes);

    const clientesComSinalCritico = clientes.filter(c => RiscoService.possuiSinalCritico(c));
    const receitaComSinalAtivo = clientes.filter(c => RiscoService.possuiSinalAtivo(c)).reduce((a, c) => a + (c.cadastro.valorMensal || 0), 0);

    // Evolução da Página do Cliente (Sprint v0.8.0) — indicadores comerciais
    // pedidos explicitamente no item 10. Todos calculados diretamente sobre
    // cadastro.modelo/licenciamento/contrato/servicosContratados/solucoesContratadas,
    // sem Service dedicado: são contagens simples sobre um campo já
    // existente no cadastro, no mesmo espírito de outros KPIs deste
    // dashboard (ex: `estrategicos`, `semVisita` acima) que também não têm
    // Service próprio. Ver ROADMAP para a decisão de não criar um
    // DashboardInfoComercialService só para isso nesta sprint.
    const clientesCloud = clientes.filter(c => c.cadastro.modelo === 'Cloud');
    const clientesOnPremise = clientes.filter(c => c.cadastro.modelo === 'On Premise');
    const totalAlunosContratados = clientes.reduce((total, c) => {
      const alunos = (c.cadastro.licenciamento || []).find(l => l.tipo === 'Alunos');
      return total + (alunos ? alunos.quantidade : 0);
    }, 0);
    const clientesComServico = (servicoId) => clientes.filter(c => (c.cadastro.servicosContratados || []).includes(servicoId));
    const servicoSustentacao = SolucaoService.listarServicos().find(s => s.nome === 'Sustentação');
    const servicoBancoHoras = SolucaoService.listarServicos().find(s => s.nome === 'Banco de Horas');
    const servicoApoioOperacao = SolucaoService.listarServicos().find(s => s.nome === 'Apoio Operação');
    const qtdSustentacao = servicoSustentacao ? clientesComServico(servicoSustentacao.id).length : 0;
    const qtdBancoHoras = servicoBancoHoras ? clientesComServico(servicoBancoHoras.id).length : 0;
    const qtdApoioOperacao = servicoApoioOperacao ? clientesComServico(servicoApoioOperacao.id).length : 0;

    const distribuicaoSolucoes = { 'Macrofuncionalidade': {}, 'Plugin': {}, 'Add-on': {} };
    clientes.forEach(c => {
      SolucaoService.solucoesDoCliente(c).forEach(s => {
        if (!distribuicaoSolucoes[s.categoria]) return;
        distribuicaoSolucoes[s.categoria][s.nome] = (distribuicaoSolucoes[s.categoria][s.nome] || 0) + 1;
      });
    });

    const contratosEmRenovacao = clientes.filter(c => (c.cadastro.contrato || {}).status === 'Em Renovação');
    const hoje = new Date();
    const em90Dias = new Date(hoje.getTime() + 90 * 24 * 60 * 60 * 1000);
    const contratosProximosVencimento = clientes.filter(c => {
      const fim = (c.cadastro.contrato || {}).dataFimVigencia;
      if (!fim) return false;
      const dataFim = new Date(fim);
      return dataFim >= hoje && dataFim <= em90Dias;
    });

    const meses = Storage.getMesesDisponiveis();
    const evolucaoFarolPorMes = meses.map(mes => {
      const snapshotsDoMes = clientes.map(c => Storage.getSnapshot(c, mes)).filter(Boolean);
      return {
        mes,
        verde: snapshotsDoMes.filter(s => s.farol === 'Verde').length,
        amarelo: snapshotsDoMes.filter(s => s.farol === 'Amarelo').length,
        vermelho: snapshotsDoMes.filter(s => s.farol === 'Vermelho').length,
        critico: snapshotsDoMes.filter(s => s.farol === 'Crítico').length,
      };
    });

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Dashboard Executivo</h1><div class="page-subtitle">Visão para apresentação à liderança · atualizado em ${Utils.formatDate(new Date(), { withTime: true })}</div></div>
        <div class="page-header-actions">
          <button class="btn btn-secondary" onclick="window.print()"><i class="fa-solid fa-print"></i> Imprimir / PDF</button>
        </div>
      </div>

      <div class="kpi-section-title">Indicadores para a Liderança</div>
      <div class="kpi-grid">
        ${kpi('Receita Mensal da Carteira', Utils.formatCurrency(receitaMensal), 'fa-solid fa-sack-dollar', 'var(--verde)', true)}
        ${kpi('Clientes Estratégicos', estrategicos.length, 'fa-solid fa-star', 'var(--primary)', true)}
        ${kpi('Receita em Risco', Utils.formatCurrency(receitaEmRisco), 'fa-solid fa-triangle-exclamation', 'var(--vermelho)', true)}
        ${kpi('Clientes Críticos', clientesCriticos.length, 'fa-solid fa-fire', 'var(--critico)', true)}
      </div>

      <div class="kpi-section-title">Sinais de Risco</div>
      <div class="kpi-grid">
        ${kpi('Clientes com sinais de risco ativos', painelRisco.totalClientesComSinalAtivo, 'fa-solid fa-triangle-exclamation', 'var(--vermelho)')}
        ${kpi('Clientes com sinal crítico', clientesComSinalCritico.length, 'fa-solid fa-fire', 'var(--critico)')}
        ${kpi('Receita com sinal de risco ativo', Utils.formatCurrency(receitaComSinalAtivo), 'fa-solid fa-sack-dollar', 'var(--amarelo)')}
        ${kpi('Tempo médio de resolução', painelRisco.tempoMedioResolucaoDias !== null ? `${painelRisco.tempoMedioResolucaoDias} dias` : '—', 'fa-solid fa-clock', 'var(--primary)')}
      </div>

      <div class="kpi-section-title">Informações Comerciais</div>
      <div class="kpi-grid">
        ${kpi('Clientes Cloud', clientesCloud.length, 'fa-solid fa-cloud', 'var(--primary)')}
        ${kpi('Clientes On Premise', clientesOnPremise.length, 'fa-solid fa-desktop', 'var(--text-muted)')}
        ${kpi('Total de alunos contratados', Utils.formatNumber(totalAlunosContratados), 'fa-solid fa-graduation-cap', 'var(--primary)')}
        ${kpi('Contratos em renovação', contratosEmRenovacao.length, 'fa-solid fa-rotate', 'var(--amarelo)')}
        ${kpi('Contratos vencendo em 90 dias', contratosProximosVencimento.length, 'fa-solid fa-calendar-days', 'var(--vermelho)')}
      </div>
      <div class="kpi-grid">
        ${kpi('Clientes com Sustentação', qtdSustentacao, 'fa-solid fa-handshake', 'var(--verde)')}
        ${kpi('Clientes com Banco de Horas', qtdBancoHoras, 'fa-solid fa-handshake', 'var(--verde)')}
        ${kpi('Clientes com Apoio Operação', qtdApoioOperacao, 'fa-solid fa-handshake', 'var(--verde)')}
      </div>

      <div class="grid-2 mt-4">
        <div class="card">
          <div class="card-title mb-3">Cloud x On Premise</div>
          <canvas id="chart-modelo-implantacao" height="220"></canvas>
        </div>
        <div class="card">
          <div class="card-title mb-3">Distribuição por Macrofuncionalidade, Plugin e Add-on</div>
          <canvas id="chart-distribuicao-solucoes" height="220"></canvas>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title mb-3">Evolução Mensal da Carteira (Farol)</div>
          <canvas id="chart-evolucao-farol" height="230"></canvas>
        </div>
        <div class="card">
          <div class="card-title mb-3">Saúde geral da carteira</div>
          <canvas id="chart-saude-geral" height="230"></canvas>
        </div>
      </div>

      <div class="grid-2 mt-4">
        <div class="card">
          <div class="card-title mb-3">🏆 Top 10 maiores clientes</div>
          ${top10Faturamento.map((c, i) => rankRow(i, c)).join('')}
        </div>
        <div class="card">
          <div class="card-title mb-3">⚠️ Top 10 maiores riscos</div>
          ${top10Risco.map((c, i) => rankRow(i, c, true)).join('')}
        </div>
      </div>

      <div class="grid-2 mt-4">
        <div class="card">
          <div class="card-title mb-3">🚨 Clientes com mais sinais de risco ativos</div>
          ${painelRisco.rankingClientesPorQtdSinais.length ? painelRisco.rankingClientesPorQtdSinais.map((x, i) => rankRowRisco(i, x)).join('') : `<div class="text-sm text-muted" style="padding:16px 0;text-align:center;">Nenhum cliente com sinal de risco ativo.</div>`}
        </div>
        <div class="card">
          <div class="card-title mb-3">Sinais de Risco por Categoria</div>
          <canvas id="chart-risco-categoria-exec" height="200"></canvas>
        </div>
      </div>

      <div class="grid-2 mt-4">
        <div class="card">
          <div class="card-title mb-3">Clientes sem visita (120+ dias ou nunca)</div>
          <div class="kpi-value" style="font-size:34px;color:var(--vermelho)">${semVisita.length}</div>
          <div class="text-sm text-muted mt-1">de ${clientes.length} clientes ativos (${Utils.formatPercent(semVisita.length / clientes.length * 100)})</div>
        </div>
        <div class="card">
          <div class="card-title mb-3">Clientes sem contato (60+ dias)</div>
          <div class="kpi-value" style="font-size:34px;color:var(--amarelo)">${semContato.length}</div>
          <div class="text-sm text-muted mt-1">de ${clientes.length} clientes ativos (${Utils.formatPercent(semContato.length / clientes.length * 100)})</div>
        </div>
      </div>
    `;

    const textColor = getTextColor();

    charts.evolucaoFarol = new Chart(Utils.qs('#chart-evolucao-farol'), {
      type: 'line',
      data: {
        labels: evolucaoFarolPorMes.map(e => Utils.monthLabel(e.mes)),
        datasets: [
          { label: 'Verde', data: evolucaoFarolPorMes.map(e => e.verde), borderColor: '#16A34A', backgroundColor: '#16A34A22', tension: 0.3 },
          { label: 'Amarelo', data: evolucaoFarolPorMes.map(e => e.amarelo), borderColor: '#EAB308', backgroundColor: '#EAB30822', tension: 0.3 },
          { label: 'Vermelho', data: evolucaoFarolPorMes.map(e => e.vermelho), borderColor: '#DC2626', backgroundColor: '#DC262622', tension: 0.3 },
        ]
      },
      options: { plugins: { legend: { labels: { color: textColor } } }, scales: { x: { ticks: { color: textColor } }, y: { ticks: { color: textColor }, beginAtZero: true } } }
    });

    const scores = clientes.map(c => Health.calcular(c).score);
    const mediaScore = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0) / scores.length) : 0;
    charts.saudeGeral = new Chart(Utils.qs('#chart-saude-geral'), {
      type: 'doughnut',
      data: {
        labels: ['Saudável', 'Atenção', 'Risco', 'Crítico'],
        datasets: [{
          data: [
            scores.filter(s=>s>=76).length,
            scores.filter(s=>s>=51&&s<76).length,
            scores.filter(s=>s>=26&&s<51).length,
            scores.filter(s=>s<26).length,
          ],
          backgroundColor: ['#16A34A','#84CC16','#EAB308','#DC2626']
        }]
      },
      options: {
        plugins: { legend: { position: 'bottom', labels: { color: textColor } } },
        cutout: '65%',
      }
    });
    // Média no centro (texto simples abaixo do gráfico, mais simples que plugin custom)
    Utils.qs('#chart-saude-geral').insertAdjacentHTML('afterend', `<div class="text-center text-sm text-muted mt-2" style="text-align:center">Health Score médio da carteira: <strong>${mediaScore}</strong></div>`);

    const categoriasRiscoExec = Object.keys(painelRisco.porCategoria);
    charts.riscoCategoriaExec = new Chart(Utils.qs('#chart-risco-categoria-exec'), {
      type: 'doughnut',
      data: {
        labels: categoriasRiscoExec,
        datasets: [{ data: categoriasRiscoExec.map(c => painelRisco.porCategoria[c]), backgroundColor: ['#DC2626', '#F97316', '#EAB308', '#6366F1', '#64748B'] }]
      },
      options: { plugins: { legend: { position: 'bottom', labels: { color: textColor } } } }
    });

    charts.modeloImplantacao = new Chart(Utils.qs('#chart-modelo-implantacao'), {
      type: 'doughnut',
      data: {
        labels: ['Cloud', 'On Premise', 'Não definido'],
        datasets: [{ data: [clientesCloud.length, clientesOnPremise.length, clientes.length - clientesCloud.length - clientesOnPremise.length], backgroundColor: [Utils.cssVar('--primary'), '#64748B', '#E2E8F0'] }]
      },
      options: { plugins: { legend: { position: 'bottom', labels: { color: textColor } } } }
    });

    const labelsSolucoes = [];
    const dadosSolucoes = [];
    const coresSolucoes = { 'Macrofuncionalidade': Utils.cssVar('--primary'), 'Plugin': '#8B5CF6', 'Add-on': '#EC4899' };
    const backgroundSolucoes = [];
    Object.keys(distribuicaoSolucoes).forEach(cat => {
      Object.keys(distribuicaoSolucoes[cat]).forEach(nome => {
        labelsSolucoes.push(`${nome} (${cat})`);
        dadosSolucoes.push(distribuicaoSolucoes[cat][nome]);
        backgroundSolucoes.push(coresSolucoes[cat]);
      });
    });
    charts.distribuicaoSolucoes = new Chart(Utils.qs('#chart-distribuicao-solucoes'), {
      type: 'bar',
      data: { labels: labelsSolucoes.length ? labelsSolucoes : ['Nenhuma solução contratada'], datasets: [{ data: dadosSolucoes.length ? dadosSolucoes : [0], backgroundColor: backgroundSolucoes.length ? backgroundSolucoes : ['#E2E8F0'] }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: textColor } }, y: { ticks: { color: textColor }, beginAtZero: true } } }
    });

    bindGotoCliente(root);
  }

  function rankRow(index, cliente, showRisk) {
    const snap = Storage.getUltimoSnapshot(cliente);
    const score = Health.calcular(cliente).score;
    return `<div class="list-item" style="cursor:pointer" data-goto="${cliente.cadastro.id}">
      <div class="avatar sm" style="background:var(--bg-subtle);color:var(--text-muted);font-weight:700;">${index+1}</div>
      <div style="flex:1;min-width:0;">
        <div class="font-semibold text-sm truncate-1">${Utils.escapeHtml(cliente.cadastro.nome)}</div>
        <div class="text-xs text-muted">${Utils.formatCurrencyCompact(cliente.cadastro.valorMensal)}/mês · Health ${score}</div>
      </div>
      ${showRisk && snap ? Utils.farolBadge(snap.farol) : ''}
    </div>`;
  }

  function rankRowRisco(index, item) {
    const cliente = item.cliente;
    const gravidade = RiscoService.gravidadeMaximaAtiva(cliente);
    const mapaGravidade = { 'Crítica': { bg: '#450A0A', text: '#FCA5A5' }, 'Alta': { bg: '#FFEDD5', text: '#9A3412' }, 'Média': { bg: '#FEF9C3', text: '#854D0E' }, 'Baixa': { bg: '#F1F5F9', text: '#475569' } };
    const c = mapaGravidade[gravidade] || mapaGravidade['Baixa'];
    return `<div class="list-item" style="cursor:pointer" data-goto="${cliente.cadastro.id}">
      <div class="avatar sm" style="background:var(--bg-subtle);color:var(--text-muted);font-weight:700;">${index+1}</div>
      <div style="flex:1;min-width:0;">
        <div class="font-semibold text-sm truncate-1">${Utils.escapeHtml(cliente.cadastro.nome)}</div>
        <div class="text-xs text-muted">${item.quantidade} sinal(is) ativo(s)</div>
      </div>
      <span class="badge" style="background:${c.bg};color:${c.text}">${Utils.escapeHtml(gravidade || '—')}</span>
    </div>`;
  }

  /* ---------- Helpers ---------- */

  function kpi(label, value, icon, color, hero = false) {
    return `<div class="kpi-card${hero ? ' hero' : ''}">
      <div class="kpi-label">${label}</div>
      <div class="kpi-value">${value}</div>
      <div class="kpi-icon" style="background:${color}18;color:${color}"><i class="${icon}"></i></div>
    </div>`;
  }

  function groupCount(list, fn) {
    const out = {};
    list.forEach(item => {
      const key = fn(item);
      out[key] = (out[key] || 0) + 1;
    });
    return out;
  }

  function getTextColor() {
    return document.documentElement.classList.contains('dark') ? '#93A0BC' : '#64748B';
  }

  return { renderMeuDia, renderMinhaCarteira, renderDashboard, renderDashboardExecutivo, bindGotoCliente };
})();
