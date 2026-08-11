/* ==========================================================================
   clientes.js — Visão da Carteira (tabela avançada) + Página do Cliente
   ========================================================================== */

const Clientes = (() => {

  /* ---------- Estado da tabela ---------- */

  const ALL_COLUMNS = [
    { key: 'nome', label: 'Cliente', fixed: true },
    { key: 'segmento', label: 'Segmento' },
    { key: 'gerenteContas', label: 'Gerente de Contas' },
    { key: 'responsavelCS', label: 'Responsável CS' },
    { key: 'valorMensal', label: 'Valor Mensal' },
    { key: 'valorAnual', label: 'Valor Anual' },
    { key: 'farol', label: 'Farol' },
    { key: 'healthScore', label: 'Health Score' },
    { key: 'riscoChurn', label: 'Risco de Churn' },
    { key: 'sinaisRisco', label: 'Sinais de Risco' },
    { key: 'modeloAtendimento', label: 'Modelo Atendimento' },
    { key: 'porte', label: 'Porte' },
    { key: 'proximaAcao', label: 'Próxima Ação' },
    { key: 'ultimaVisita', label: 'Última Visita' },
  ];

  let state = {
    search: '',
    sortKey: 'nome',
    sortDir: 'asc',
    page: 1,
    pageSize: 20,
    hiddenColumns: [],
    filters: { segmento: [], farol: [], gerenteContas: [], responsavelCS: [], riscoChurn: [] },
  };

  function buildRows() {
    return Storage.getClientes().filter(c => c.cadastro.ativo).map(c => {
      const snap = Storage.getUltimoSnapshot(c);
      const { score } = Health.calcular(c);
      const ultimaVisita = [...(c.visitas||[])].sort((a,b)=>new Date(b.data)-new Date(a.data))[0];
      const sinaisAtivos = RiscoService.listarAtivosPorCliente(c);
      return {
        id: c.cadastro.id,
        nome: c.cadastro.nome,
        segmento: c.cadastro.segmento,
        gerenteContas: c.cadastro.gerenteContas,
        responsavelCS: c.cadastro.responsavelCS,
        valorMensal: c.cadastro.valorMensal,
        valorAnual: c.cadastro.valorAnual,
        farol: snap ? snap.farol : null,
        healthScore: score,
        riscoChurn: snap ? snap.riscoChurn : null,
        sinaisRiscoQtd: sinaisAtivos.length,
        sinaisRiscoGravidade: RiscoService.gravidadeMaximaAtiva(c),
        sinaisRiscoCategorias: [...new Set(sinaisAtivos.map(s => s.categoria))],
        modeloAtendimento: c.cadastro.modeloAtendimento,
        porte: c.cadastro.porte,
        proximaAcao: snap ? snap.proximaAcao : null,
        ultimaVisita: ultimaVisita ? ultimaVisita.data : null,
        _cliente: c,
      };
    });
  }

  function applyFiltersSort(rows) {
    let out = rows;
    if (state.search) {
      const q = state.search.toLowerCase();
      out = out.filter(r => r.nome.toLowerCase().includes(q) || (r.gerenteContas||'').toLowerCase().includes(q) || (r.responsavelCS||'').toLowerCase().includes(q));
    }
    Object.keys(state.filters).forEach(key => {
      const vals = state.filters[key];
      if (vals && vals.length) out = out.filter(r => vals.includes(r[key]));
    });
    out = [...out].sort((a, b) => {
      let va = a[state.sortKey], vb = b[state.sortKey];
      if (typeof va === 'string') va = va || '';
      if (typeof vb === 'string') vb = vb || '';
      if (va === null || va === undefined) va = '';
      if (vb === null || vb === undefined) vb = '';
      if (va < vb) return state.sortDir === 'asc' ? -1 : 1;
      if (va > vb) return state.sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return out;
  }

  function renderCarteira(root) {
    const allRows = buildRows();
    const filtered = applyFiltersSort(allRows);
    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    state.page = Math.min(state.page, totalPages);
    const pageRows = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);
    const visibleCols = ALL_COLUMNS.filter(c => !state.hiddenColumns.includes(c.key));

    const gerentes = uniqueVals(allRows, 'gerenteContas');
    const responsaveis = uniqueVals(allRows, 'responsavelCS');

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Visão da Carteira</h1><div class="page-subtitle">${filtered.length} de ${allRows.length} clientes</div></div>
        <div class="page-header-actions">
          <button class="btn btn-secondary" id="btn-export-csv"><i class="fa-solid fa-file-csv"></i> CSV</button>
          <button class="btn btn-secondary" id="btn-export-xlsx"><i class="fa-solid fa-file-excel"></i> Excel</button>
          <button class="btn btn-secondary" id="btn-print"><i class="fa-solid fa-print"></i> Imprimir</button>
          <button class="btn btn-primary" id="btn-novo-cliente"><i class="fa-solid fa-plus"></i> Novo Cliente</button>
        </div>
      </div>

      <div class="table-toolbar">
        <div class="search-input-wrap"><i class="fa-solid fa-magnifying-glass"></i><input class="form-input" style="width:260px" id="tbl-search" placeholder="Buscar cliente, gerente, CS..." value="${Utils.escapeHtml(state.search)}"></div>
        <button class="btn btn-secondary btn-sm" id="btn-filtros"><i class="fa-solid fa-filter"></i> Filtros ${activeFilterCount() ? `(${activeFilterCount()})` : ''}</button>
        <button class="btn btn-secondary btn-sm" id="btn-colunas"><i class="fa-solid fa-table-columns"></i> Colunas</button>
        <button class="btn btn-ghost btn-sm" id="btn-limpar-filtros" ${activeFilterCount()||state.search ? '' : 'style="display:none"'}>Limpar</button>
        <div class="spacer"></div>
        <select class="form-select" id="tbl-pagesize" style="width:auto">
          <option value="10" ${state.pageSize===10?'selected':''}>10 / página</option>
          <option value="20" ${state.pageSize===20?'selected':''}>20 / página</option>
          <option value="50" ${state.pageSize===50?'selected':''}>50 / página</option>
          <option value="100" ${state.pageSize===100?'selected':''}>100 / página</option>
        </select>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead><tr>${visibleCols.map(col => thCell(col)).join('')}</tr></thead>
          <tbody>
            ${pageRows.length ? pageRows.map(r => rowHtml(r, visibleCols)).join('') : `<tr><td colspan="${visibleCols.length}"><div class="empty-state"><i class="fa-solid fa-inbox"></i><h4>Nenhum cliente encontrado</h4><p>Tente ajustar os filtros ou a busca.</p></div></td></tr>`}
          </tbody>
        </table>
        <div class="pagination">
          <span>Mostrando ${pageRows.length ? ((state.page-1)*state.pageSize+1) : 0}–${Math.min(state.page*state.pageSize, filtered.length)} de ${filtered.length}</span>
          <div class="pagination-controls">
            <button ${state.page<=1?'disabled':''} id="pg-prev"><i class="fa-solid fa-chevron-left"></i></button>
            ${pageButtons(state.page, totalPages)}
            <button ${state.page>=totalPages?'disabled':''} id="pg-next"><i class="fa-solid fa-chevron-right"></i></button>
          </div>
        </div>
      </div>
    `;

    // Bind events
    Utils.qs('#tbl-search').addEventListener('input', Utils.debounce(e => { state.search = e.target.value; state.page = 1; renderCarteira(root); }, 200));
    Utils.qs('#tbl-pagesize').addEventListener('change', e => { state.pageSize = parseInt(e.target.value); state.page = 1; renderCarteira(root); });
    Utils.qs('#pg-prev')?.addEventListener('click', () => { state.page--; renderCarteira(root); });
    Utils.qs('#pg-next')?.addEventListener('click', () => { state.page++; renderCarteira(root); });
    Utils.qsa('.pg-num', root).forEach(b => b.addEventListener('click', () => { state.page = parseInt(b.dataset.p); renderCarteira(root); }));
    Utils.qsa('th[data-sort]', root).forEach(th => th.addEventListener('click', () => {
      const k = th.dataset.sort;
      if (state.sortKey === k) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      else { state.sortKey = k; state.sortDir = 'asc'; }
      renderCarteira(root);
    }));
    Utils.qsa('tbody tr[data-id]', root).forEach(tr => tr.addEventListener('click', () => App.goToCliente(tr.dataset.id)));
    Utils.qs('#btn-export-csv').addEventListener('click', () => exportCSV(filtered, visibleCols));
    Utils.qs('#btn-export-xlsx').addEventListener('click', () => exportXLSX(filtered, visibleCols));
    Utils.qs('#btn-print').addEventListener('click', () => window.print());
    Utils.qs('#btn-novo-cliente').addEventListener('click', abrirModalNovoCliente);
    Utils.qs('#btn-limpar-filtros')?.addEventListener('click', () => {
      state.search=''; state.filters = { segmento: [], farol: [], gerenteContas: [], responsavelCS: [], riscoChurn: [] };
      renderCarteira(root);
    });
    Utils.qs('#btn-filtros').addEventListener('click', (e) => abrirPopoverFiltros(e.target, root, gerentes, responsaveis));
    Utils.qs('#btn-colunas').addEventListener('click', (e) => abrirPopoverColunas(e.target, root));
  }

  function thCell(col) {
    const isSorted = state.sortKey === col.key;
    const icon = isSorted ? (state.sortDir === 'asc' ? 'fa-arrow-up' : 'fa-arrow-down') : 'fa-sort';
    return `<th data-sort="${col.key}">${col.label} <i class="fa-solid ${icon}"></i></th>`;
  }

  function rowHtml(r, cols) {
    return `<tr data-id="${r.id}">${cols.map(col => `<td>${renderCell(col.key, r)}</td>`).join('')}</tr>`;
  }

  function renderCell(key, r) {
    switch (key) {
      case 'nome': return `<div class="flex items-center gap-2"><div class="avatar sm">${Utils.initials(r.nome)}</div><span class="cell-name">${Utils.escapeHtml(r.nome)}</span>${sinalRiscoIndicador(r, true)}</div>`;
      case 'segmento': return Utils.segmentoBadge(r.segmento);
      case 'valorMensal': return Utils.formatCurrency(r.valorMensal);
      case 'valorAnual': return Utils.formatCurrency(r.valorAnual);
      case 'farol': return r.farol ? Utils.farolBadge(r.farol) : '<span class="cell-muted">—</span>';
      case 'healthScore': return healthCellHtml(r.healthScore);
      case 'riscoChurn': return r.riscoChurn ? Utils.riscoBadge(r.riscoChurn) : '<span class="cell-muted">—</span>';
      case 'sinaisRisco': return sinalRiscoCelula(r);
      case 'proximaAcao': return r.proximaAcao ? `<span class="text-sm">${Utils.escapeHtml(r.proximaAcao)}</span>` : '<span class="cell-muted">—</span>';
      case 'ultimaVisita': return r.ultimaVisita ? Utils.formatDate(r.ultimaVisita) : '<span class="cell-muted">Nunca</span>';
      case 'gerenteContas': case 'responsavelCS': case 'modeloAtendimento': case 'porte':
        return r[key] ? Utils.escapeHtml(r[key]) : '<span class="cell-muted">—</span>';
      default: return r[key] ?? '—';
    }
  }

  // Emoji do sinal de risco por gravidade — usado tanto como destaque
  // junto ao nome do cliente quanto na coluna dedicada. 🚨 marca qualquer
  // cliente com sinal ativo (visão rápida "possui sinais ativos"); a cor
  // específica (🔴🟠🟡) reflete a gravidade máxima entre os sinais ativos.
  const EMOJI_GRAVIDADE = { 'Crítica': '🔴', 'Alta': '🟠', 'Média': '🟡', 'Baixa': '⚪' };

  function sinalRiscoIndicador(r, compacto) {
    if (!r.sinaisRiscoQtd) return '';
    const emoji = EMOJI_GRAVIDADE[r.sinaisRiscoGravidade] || '🚨';
    const titulo = `${r.sinaisRiscoQtd} sinal(is) de risco ativo(s) — gravidade máxima: ${r.sinaisRiscoGravidade}`;
    return compacto ? `<span title="${Utils.escapeHtml(titulo)}" style="cursor:help;">${emoji}</span>` : '';
  }

  function sinalRiscoCelula(r) {
    if (!r.sinaisRiscoQtd) return '<span class="cell-muted">—</span>';
    const emoji = EMOJI_GRAVIDADE[r.sinaisRiscoGravidade] || '🚨';
    return `<span class="text-sm" title="${Utils.escapeHtml(r.sinaisRiscoCategorias.join(', '))}">${emoji} ${r.sinaisRiscoQtd} ativo(s)</span>`;
  }

  function healthCellHtml(score) {
    const color = Utils.healthColor(score);
    return `<div class="flex items-center gap-2"><div class="progress-bar" style="width:60px"><div class="progress-bar-fill" style="width:${score}%;background:${color}"></div></div><span class="text-sm font-semibold" style="color:${color}">${score}</span></div>`;
  }

  function uniqueVals(rows, key) {
    return Array.from(new Set(rows.map(r => r[key]).filter(Boolean))).sort();
  }

  function activeFilterCount() {
    return Object.values(state.filters).reduce((a, v) => a + (v ? v.length : 0), 0);
  }

  function pageButtons(page, total) {
    let html = '';
    const maxButtons = 5;
    let start = Math.max(1, page - 2);
    let end = Math.min(total, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let i = start; i <= end; i++) {
      html += `<button class="pg-num ${i===page?'active':''}" data-p="${i}">${i}</button>`;
    }
    return html;
  }

  function abrirPopoverFiltros(anchor, root, gerentes, responsaveis) {
    fecharPopovers();
    const config = Storage.getConfig();
    const pop = Utils.el(`<div class="popover" style="width:280px;">
      ${filterGroup('Segmento', 'segmento', config.segmentos)}
      ${filterGroup('Farol', 'farol', config.farois)}
      ${filterGroup('Risco de Churn', 'riscoChurn', config.riscos)}
      ${filterGroup('Gerente de Contas', 'gerenteContas', gerentes)}
      ${filterGroup('Responsável CS', 'responsavelCS', responsaveis)}
      <div class="divider"></div>
      <button class="btn btn-primary btn-sm w-full" id="pop-aplicar-filtros">Aplicar</button>
    </div>`);
    positionPopover(pop, anchor);
    document.body.appendChild(pop);
    Utils.qs('#pop-aplicar-filtros', pop).addEventListener('click', () => {
      Utils.qsa('input[type=checkbox][data-fgroup]', pop).forEach(chk => {
        const group = chk.dataset.fgroup;
        state.filters[group] = state.filters[group] || [];
        if (chk.checked) { if (!state.filters[group].includes(chk.value)) state.filters[group].push(chk.value); }
        else { state.filters[group] = state.filters[group].filter(v => v !== chk.value); }
      });
      state.page = 1;
      fecharPopovers();
      renderCarteira(root);
    });
    setTimeout(() => document.addEventListener('click', outsideCloseHandler, { once: true }), 10);
  }

  function filterGroup(label, key, values) {
    return `<div class="mb-2">
      <div class="text-xs font-semibold text-muted mb-1">${label}</div>
      ${values.map(v => `<label class="checkbox-row"><input type="checkbox" data-fgroup="${key}" value="${Utils.escapeHtml(v)}" ${state.filters[key]?.includes(v)?'checked':''}> <span class="text-sm">${Utils.escapeHtml(key === 'segmento' ? Utils.segmentoLabel(v) : v)}</span></label>`).join('')}
    </div>`;
  }

  function abrirPopoverColunas(anchor, root) {
    fecharPopovers();
    const pop = Utils.el(`<div class="popover" style="width:220px;">
      <div class="text-xs font-semibold text-muted mb-2">Exibir colunas</div>
      ${ALL_COLUMNS.map(c => `<label class="checkbox-row"><input type="checkbox" data-col="${c.key}" ${state.hiddenColumns.includes(c.key)?'':'checked'} ${c.fixed?'disabled':''}> <span class="text-sm">${c.label}</span></label>`).join('')}
    </div>`);
    positionPopover(pop, anchor);
    document.body.appendChild(pop);
    Utils.qsa('input[data-col]', pop).forEach(chk => chk.addEventListener('change', () => {
      const key = chk.dataset.col;
      if (chk.checked) state.hiddenColumns = state.hiddenColumns.filter(k => k !== key);
      else if (!state.hiddenColumns.includes(key)) state.hiddenColumns.push(key);
      renderCarteira(root);
      setTimeout(() => abrirPopoverColunas(anchor, root), 0);
    }));
    setTimeout(() => document.addEventListener('click', outsideCloseHandler, { once: true }), 10);
  }

  function positionPopover(pop, anchor) {
    pop.style.position = 'fixed';
    const rect = anchor.getBoundingClientRect();
    pop.style.top = (rect.bottom + 6) + 'px';
    pop.style.left = Math.min(rect.left, window.innerWidth - 300) + 'px';
  }

  function outsideCloseHandler(e) {
    if (!e.target.closest('.popover')) fecharPopovers();
  }

  function fecharPopovers() {
    Utils.qsa('.popover').forEach(p => p.remove());
  }

  /* ---------- Exportação ---------- */

  function exportCSV(rows, cols) {
    const data = rows.map(r => {
      const obj = {};
      cols.forEach(c => obj[c.label] = plainValue(c.key, r));
      return obj;
    });
    Utils.downloadCSV(data, 'carteira_farol.csv');
    Utils.toast('CSV exportado com sucesso', 'success');
  }

  function exportXLSX(rows, cols) {
    const data = rows.map(r => {
      const obj = {};
      cols.forEach(c => obj[c.label] = plainValue(c.key, r));
      return obj;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Carteira');
    XLSX.writeFile(wb, 'carteira_farol.xlsx');
    Utils.toast('Excel exportado com sucesso', 'success');
  }

  function plainValue(key, r) {
    if (key === 'valorMensal' || key === 'valorAnual') return r[key];
    if (key === 'ultimaVisita') return r[key] ? Utils.formatDate(r[key]) : '';
    return r[key] ?? '';
  }

  /* ==========================================================================
     PÁGINA DO CLIENTE
     ========================================================================== */

  const TABS = [
    { id: 'resumo', label: 'Resumo', icon: 'fa-id-card' },
    { id: 'timeline', label: 'Timeline', icon: 'fa-timeline' },
    { id: 'visitas', label: 'Visitas', icon: 'fa-person-walking-arrow-right' },
    { id: 'planos', label: 'Plano de Ação', icon: 'fa-list-check' },
    { id: 'sacs', label: 'SACs', icon: 'fa-headset' },
    { id: 'riscos', label: 'Sinais de Risco', icon: 'fa-triangle-exclamation' },
    { id: 'anotacoes', label: 'Anotações', icon: 'fa-note-sticky' },
    { id: 'documentos', label: 'Documentos', icon: 'fa-paperclip' },
    { id: 'historico', label: 'Histórico', icon: 'fa-clock-rotate-left' },
    { id: 'indicadores', label: 'Indicadores', icon: 'fa-chart-line' },
  ];

  function renderPerfil(root, clienteId, tab = 'resumo', itemId) {
    const cliente = Storage.getClienteById(clienteId);
    if (!cliente) {
      root.innerHTML = `<div class="empty-state"><i class="fa-solid fa-user-slash"></i><h4>Cliente não encontrado</h4><button class="btn btn-secondary mt-2" onclick="App.navigate('carteira')">Voltar para a carteira</button></div>`;
      return;
    }
    const { score } = Health.calcular(cliente);
    const snap = Storage.getUltimoSnapshot(cliente);
    const scoreColor = Utils.healthColor(score);
    const sinaisAtivos = RiscoService.listarAtivosPorCliente(cliente);
    const sinaisAtivosCount = sinaisAtivos.length;
    const gravidadeMaxima = RiscoService.gravidadeMaximaAtiva(cliente);

    root.innerHTML = `
      <div class="breadcrumb"><a href="#" id="bc-carteira">Carteira</a> <i class="fa-solid fa-angle-right"></i> <span>${Utils.escapeHtml(cliente.cadastro.nome)}</span></div>

      <div class="card mb-4 cliente-header-card">
        <div class="cliente-header-identidade">
          <div class="avatar lg cliente-avatar-hero" style="background:${scoreColor}">${Utils.initials(cliente.cadastro.nome)}</div>
          <div class="cliente-header-info">
            <div class="flex items-center gap-2" style="flex-wrap:wrap;">
              <h2 style="font-size:20px;">${Utils.escapeHtml(cliente.cadastro.nome)}</h2>
              ${cliente.cadastro.sigla ? `<span class="badge badge-outline-inverse">${Utils.escapeHtml(cliente.cadastro.sigla)}</span>` : ''}
              ${Utils.segmentoBadge(cliente.cadastro.segmento)}
              ${snap ? Utils.farolBadge(snap.farol) : ''}
              ${snap ? Utils.riscoBadge(snap.riscoChurn) : ''}
              ${sinaisAtivosCount ? `<span class="badge" style="background:#450A0A;color:#FCA5A5;cursor:pointer;" id="badge-sinais-ativos"><i class="fa-solid fa-triangle-exclamation"></i> ${sinaisAtivosCount} sinal(is) de risco ativo(s) — ${Utils.escapeHtml(gravidadeMaxima)}</span>` : ''}
            </div>
            <div class="text-sm mt-1 cliente-header-subinfo">
              ${Utils.escapeHtml(cliente.cadastro.gerenteContas || '—')} (Gerente) · ${Utils.escapeHtml(cliente.cadastro.responsavelCS || 'A definir')} (CS) · ${Utils.escapeHtml(cliente.cadastro.modeloAtendimento || '—')}
            </div>
          </div>
          <div class="cliente-header-actions">
            <button class="btn btn-primary" id="btn-analisar-cliente"><i class="fa-solid fa-wand-magic-sparkles"></i> Analisar Cliente</button>
            <button class="btn btn-secondary-inverse" id="btn-editar-cadastro"><i class="fa-solid fa-pen"></i> Editar cadastro</button>
          </div>
        </div>
        <div class="cliente-header-metricas">
          <div><div class="text-xs text-muted">Valor mensal</div><div class="font-semibold">${Utils.formatCurrency(cliente.cadastro.valorMensal)}</div></div>
          <div><div class="text-xs text-muted">Valor anual</div><div class="font-semibold">${Utils.formatCurrency(cliente.cadastro.valorAnual)}</div></div>
          <div><div class="text-xs text-muted">Health Score</div><div class="font-semibold" style="color:${scoreColor}">${score} · ${Health.classificar(score)}</div></div>
          <div><div class="text-xs text-muted">Última visita</div><div class="font-semibold">${lastVisitLabel(cliente)}</div></div>
        </div>
      </div>


      ${renderCentralInformacoes(cliente)}

      <div class="tabs" id="cliente-tabs">
        ${TABS.map(t => `<button class="tab-btn ${t.id===tab?'active':''}" data-tab="${t.id}"><i class="fa-solid ${t.icon}"></i> ${t.label}${t.id==='riscos' && sinaisAtivosCount ? ` <span class="badge badge-outline" style="padding:1px 6px;">${sinaisAtivosCount}</span>` : ''}</button>`).join('')}
      </div>

      <div id="tab-content"></div>
    `;

    Utils.qs('#bc-carteira').addEventListener('click', (e) => { e.preventDefault(); App.navigate('carteira'); });
    Utils.qsa('#cliente-tabs .tab-btn').forEach(btn => btn.addEventListener('click', () => App.goToCliente(clienteId, btn.dataset.tab)));
    Utils.qs('#btn-analisar-cliente').addEventListener('click', () => AnaliseIA.abrirModal(cliente));
    Utils.qs('#btn-editar-cadastro').addEventListener('click', () => abrirModalEditarCadastro(cliente));
    Utils.qs('#badge-sinais-ativos')?.addEventListener('click', () => App.goToCliente(clienteId, 'riscos'));
    Utils.qs('#btn-editar-info-comercial')?.addEventListener('click', () => abrirModalInfoComercial(cliente));
    Utils.qs('#btn-editar-solucoes')?.addEventListener('click', () => abrirModalSolucoes(cliente));

    renderTabContent(Utils.qs('#tab-content'), cliente, tab, itemId);
  }

  /* ==========================================================================
     CENTRAL DE INFORMAÇÕES (Sprint v0.8.0 — Evolução da Página do Cliente)
     ==========================================================================
     5 cards elegantes, com badges e ícones, para que qualquer colaborador
     entenda o cliente em menos de um minuto sem consultar planilhas
     externas: Informações Gerais, Modelo + Licenciamento, Contrato,
     Serviços Contratados, Soluções Contratadas (Macrofuncionalidades,
     Plugins, Add-ons). Toda edição passa por modal dedicado — nenhum campo
     é editado inline nesta grade, para manter a leitura rápida e limpa.
     ========================================================================== */

  function renderCentralInformacoes(cliente) {
    const c = cliente.cadastro;
    const servicos = SolucaoService.servicosDoCliente(cliente);
    const solucoesPorCategoria = SolucaoService.solucoesDoClientePorCategoria(cliente);
    const contrato = c.contrato || {};
    const vigenciaTexto = contrato.dataInicioVigencia && contrato.dataFimVigencia
      ? `${Utils.formatDate(contrato.dataInicioVigencia)} até ${Utils.formatDate(contrato.dataFimVigencia)}`
      : (contrato.dataInicioVigencia ? `Desde ${Utils.formatDate(contrato.dataInicioVigencia)}` : null);

    return `
      <div class="card mb-4">
        <div class="info-header">
          <div class="card-title" style="margin:0;"><i class="fa-solid fa-circle-info" style="color:var(--primary);margin-right:6px;"></i>Central de Informações</div>
          <div class="flex gap-2" style="flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" id="btn-editar-info-comercial"><i class="fa-solid fa-pen"></i> Editar informações</button>
            <button class="btn btn-secondary btn-sm" id="btn-editar-solucoes"><i class="fa-solid fa-cubes"></i> Gerenciar soluções</button>
          </div>
        </div>
        <div class="info-grid">

          <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-building"></i> Informações Gerais</div>
            <div class="info-row"><span>Nome oficial</span><strong>${c.nomeOficial ? Utils.escapeHtml(c.nomeOficial) : '—'}</strong></div>
            <div class="info-row"><span>Nome de exibição</span><strong>${Utils.escapeHtml(c.nome)}</strong></div>
            <div class="info-row"><span>Nome curto</span><strong>${c.nomeCurto ? Utils.escapeHtml(c.nomeCurto) : '—'}</strong></div>
            <div class="info-row"><span>Sigla</span><strong>${c.sigla ? Utils.escapeHtml(c.sigla) : '—'}</strong></div>
            <div class="info-row"><span>Cidade/UF</span><strong>${c.cidade ? `${Utils.escapeHtml(c.cidade)}${c.uf ? '/' + Utils.escapeHtml(c.uf) : ''}` : '—'}</strong></div>
            <div class="info-row"><span>Segmento</span><strong>${Utils.escapeHtml(Utils.segmentoLabel(c.segmento))}</strong></div>
            <div class="info-row"><span>Porte</span><strong>${c.porte ? Utils.escapeHtml(c.porte) : '—'}</strong></div>
            <div class="info-row"><span>Status</span><strong>${c.ativo ? '<span class="badge" style="background:#DCFCE7;color:#166534;">Ativo</span>' : '<span class="badge" style="background:#F1F5F9;color:#475569;">Inativo</span>'}</strong></div>
          </div>

          <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-server"></i> Modelo &amp; Licenciamento</div>
            <div class="info-row"><span>Modelo</span><strong>${c.modelo ? `<span class="badge badge-outline"><i class="fa-solid ${c.modelo==='Cloud'?'fa-cloud':'fa-desktop'}"></i> ${Utils.escapeHtml(c.modelo)}</span>` : '<span class="text-muted">Não definido</span>'}</strong></div>
            ${(c.licenciamento||[]).length ? (c.licenciamento).map(l => `<div class="info-row"><span>${Utils.escapeHtml(l.tipo)}</span><strong>${Utils.formatNumber(l.quantidade)}</strong></div>`).join('') : `<div class="text-sm text-muted mt-2">Nenhum licenciamento registrado.</div>`}
          </div>

          <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-file-contract"></i> Contrato</div>
            <div class="info-row"><span>Status</span><strong>${contrato.status ? contratoStatusBadge(contrato.status) : '<span class="text-muted">Não definido</span>'}</strong></div>
            <div class="info-row"><span>Vigência</span><strong>${vigenciaTexto ? Utils.escapeHtml(vigenciaTexto) : '—'}</strong></div>
            <div class="info-row"><span>Próxima renovação</span><strong>${contrato.proximaRenovacao ? Utils.formatDate(contrato.proximaRenovacao) : '—'}</strong></div>
            ${contrato.observacoes ? `<div class="text-sm text-muted mt-2">${Utils.escapeHtml(contrato.observacoes)}</div>` : ''}
          </div>

          <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-handshake"></i> Serviços Contratados</div>
            ${servicos.length ? servicos.map(s => `<div class="info-check"><i class="fa-solid fa-circle-check" style="color:var(--verde)"></i> ${Utils.escapeHtml(s.nome)}</div>`).join('') : `<div class="text-sm text-muted">Nenhum serviço contratado registrado.</div>`}
          </div>

          <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-cubes"></i> Soluções Contratadas</div>
            ${Object.keys(solucoesPorCategoria).length ? Object.keys(solucoesPorCategoria).map(cat => `
              <div class="text-xs text-muted font-semibold mt-2" style="text-transform:uppercase;letter-spacing:0.03em;">${Utils.escapeHtml(cat)}s</div>
              <div class="flex gap-1 mt-1" style="flex-wrap:wrap;">
                ${solucoesPorCategoria[cat].map(s => `<span class="badge badge-outline">${Utils.escapeHtml(s.nome)}</span>`).join('')}
              </div>
            `).join('') : `<div class="text-sm text-muted">Nenhuma solução contratada registrada.</div>`}
          </div>

        </div>
      </div>
    `;
  }

  function contratoStatusBadge(status) {
    const map = {
      'Ativo': { bg: '#DCFCE7', text: '#166534' },
      'Em Renovação': { bg: '#FEF9C3', text: '#854D0E' },
      'Renovado': { bg: '#DBEAFE', text: '#1E40AF' },
      'Encerrando': { bg: '#FFEDD5', text: '#9A3412' },
      'Encerrado': { bg: '#F1F5F9', text: '#475569' },
    };
    const c = map[status] || map['Encerrado'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}">${Utils.escapeHtml(status)}</span>`;
  }


  function lastVisitLabel(cliente) {
    const ultima = [...(cliente.visitas||[])].sort((a,b)=>new Date(b.data)-new Date(a.data))[0];
    return ultima ? Utils.formatDate(ultima.data) : 'Nunca';
  }

  function renderTabContent(container, cliente, tab, itemId) {
    switch (tab) {
      case 'resumo': return renderTabResumo(container, cliente);
      case 'timeline': return Timeline.renderCliente(container, cliente);
      case 'visitas': return Visitas.renderCliente(container, cliente, itemId);
      case 'planos': return Planos.renderCliente(container, cliente, itemId);
      case 'sacs': return Sacs.renderCliente(container, cliente, itemId);
      case 'riscos': return Riscos.renderCliente(container, cliente, itemId);
      case 'anotacoes': return renderTabAnotacoes(container, cliente);
      case 'documentos': return renderTabDocumentos(container, cliente);
      case 'historico': return renderTabHistorico(container, cliente);
      case 'indicadores': return renderTabIndicadores(container, cliente);
      default: container.innerHTML = '';
    }
  }

  function renderTabResumo(container, cliente) {
    const insightsCliente = Insights.gerarInsightsCliente(cliente);
    const snap = Storage.getUltimoSnapshot(cliente);
    const proximasVisitas = (cliente.visitas || []).filter(v => v.data >= Storage.todayISO()).sort((a,b)=>a.data.localeCompare(b.data));
    const planosAbertos = (cliente.planos || []).filter(p => p.status !== 'Concluído');
    const sacsAbertos = (cliente.sacs || []).filter(s => s.status !== 'Encerrado' && s.status !== 'Resolvido');

    // Evolução do Resumo Executivo (v0.9.0) — consolida em um único lugar o
    // que antes exigia navegar por várias abas: informações comerciais
    // resumidas, riscos ativos, principais anotações, última visita/reunião
    // e próximos compromissos. Todas as funções usadas abaixo já existem em
    // Services criados em sprints anteriores (RiscoService desde a v0.10.0,
    // SolucaoService desde a v0.8.0) — nenhuma lógica nova de agregação foi
    // criada, apenas consolidada nesta tela.
    const visitasPassadas = (cliente.visitas || []).filter(v => v.data < Storage.todayISO()).sort((a,b)=>b.data.localeCompare(a.data));
    const ultimaVisita = visitasPassadas.find(v => v.tipo !== 'Reunião') || null;
    const ultimaReuniao = visitasPassadas.find(v => v.tipo === 'Reunião') || null;
    const sinaisAtivos = RiscoService.listarAtivosPorCliente(cliente);
    const gravidadeMaxima = RiscoService.gravidadeMaximaAtiva(cliente);
    const anotacoesPrincipais = [...(cliente.anotacoes || [])].sort((a,b)=>new Date(b.data)-new Date(a.data)).slice(0, 3);
    const servicosResumo = SolucaoService.servicosDoCliente(cliente);
    const solucoesResumo = SolucaoService.solucoesDoCliente(cliente);

    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-title mb-2">Descrição do cenário atual</div>
          <div class="text-sm" style="line-height:1.6">${snap && snap.descricaoCenario ? Utils.escapeHtml(snap.descricaoCenario) : '<span class="text-muted">Nenhuma descrição registrada para o mês atual.</span>'}</div>
          <div class="divider"></div>
          <div class="flex justify-between text-sm"><span class="text-muted">Motivos</span><span class="font-semibold">${snap?.motivos ? Utils.escapeHtml(snap.motivos) : '—'}</span></div>
          <div class="flex justify-between text-sm mt-2"><span class="text-muted">Próxima ação</span><span class="font-semibold">${snap?.proximaAcao ? Utils.escapeHtml(snap.proximaAcao) : '—'}</span></div>
          <div class="flex justify-between text-sm mt-2"><span class="text-muted">Cadência de visita</span><span class="font-semibold">${Utils.escapeHtml(cliente.cadastro.cadenciaVisita || '—')}</span></div>
          <div class="flex justify-between text-sm mt-2"><span class="text-muted">Frequência de contato</span><span class="font-semibold">${Utils.escapeHtml(cliente.cadastro.frequenciaContato || '—')}</span></div>
        </div>
        <div class="card">
          <div class="card-title mb-2">Insights automáticos</div>
          ${insightsCliente.length ? insightsCliente.map(i => `
            <div class="list-item severity-${i.severidade}" style="border-radius:6px;">
              <i class="fa-solid ${i.severidade==='alta'?'fa-triangle-exclamation':i.severidade==='positiva'?'fa-circle-check':'fa-circle-info'}" style="margin-top:2px;color:${i.severidade==='alta'?'var(--vermelho)':i.severidade==='positiva'?'var(--verde)':'var(--amarelo)'}"></i>
              <div><div class="text-sm font-semibold">${Utils.escapeHtml(i.texto)}</div>${i.detalhe ? `<div class="text-xs text-muted mt-1">${Utils.escapeHtml(i.detalhe)}</div>` : ''}</div>
            </div>
          `).join('') : `<div class="empty-state"><i class="fa-solid fa-circle-check"></i><h4>Tudo tranquilo</h4><p>Nenhum ponto de atenção identificado.</p></div>`}
        </div>
      </div>

      <div class="grid-2 mt-4">
        <div class="card">
          <div class="card-title mb-2"><i class="fa-solid fa-circle-info" style="color:var(--primary);"></i> Informações comerciais</div>
          <div class="info-row"><span>Modelo</span><strong>${cliente.cadastro.modelo ? Utils.escapeHtml(cliente.cadastro.modelo) : '—'}</strong></div>
          <div class="info-row"><span>Contrato</span><strong>${cliente.cadastro.contrato?.status ? contratoStatusBadge(cliente.cadastro.contrato.status) : '<span class="text-muted">Não definido</span>'}</strong></div>
          <div class="info-row"><span>Próxima renovação</span><strong>${cliente.cadastro.contrato?.proximaRenovacao ? Utils.formatDate(cliente.cadastro.contrato.proximaRenovacao) : '—'}</strong></div>
          <div class="info-row"><span>Serviços</span><strong>${servicosResumo.length ? servicosResumo.map(s=>Utils.escapeHtml(s.nome)).join(', ') : '<span class="text-muted">Nenhum</span>'}</strong></div>
          <div class="info-row"><span>Soluções</span><strong>${solucoesResumo.length ? `${solucoesResumo.length} contratada(s)` : '<span class="text-muted">Nenhuma</span>'}</strong></div>
        </div>
        <div class="card">
          <div class="card-title mb-2"><i class="fa-solid fa-triangle-exclamation" style="color:var(--vermelho);"></i> Sinais de risco ativos</div>
          ${sinaisAtivos.length ? `
            <div class="text-sm mb-2">${sinaisAtivos.length} sinal(is) ativo(s) — gravidade máxima: ${Utils.escapeHtml(gravidadeMaxima)}</div>
            ${sinaisAtivos.slice(0,3).map(s => `<div class="text-sm mb-1"><strong>${Utils.escapeHtml(s.categoria)}</strong>${s.tipo ? ' — ' + Utils.escapeHtml(s.tipo) : ''}</div>`).join('')}
          ` : `<div class="text-sm text-muted">Nenhum sinal de risco ativo.</div>`}
        </div>
      </div>

      <div class="grid-2 mt-4">
        <div class="card">
          <div class="card-title mb-2"><i class="fa-solid fa-note-sticky" style="color:var(--primary);"></i> Principais anotações</div>
          ${anotacoesPrincipais.length ? anotacoesPrincipais.map(n => `<div class="text-sm mb-2"><strong>${Utils.formatDate(n.data)}</strong> — ${Utils.escapeHtml(Utils.truncate(n.texto, 120))}</div>`).join('') : `<div class="text-sm text-muted">Nenhuma anotação registrada.</div>`}
        </div>
        <div class="card">
          <div class="card-title mb-2"><i class="fa-solid fa-person-walking-arrow-right" style="color:var(--primary);"></i> Última visita e última reunião</div>
          <div class="info-row"><span>Última visita</span><strong>${ultimaVisita ? Utils.formatDate(ultimaVisita.data) : '<span class="text-muted">Nunca</span>'}</strong></div>
          <div class="info-row"><span>Última reunião</span><strong>${ultimaReuniao ? Utils.formatDate(ultimaReuniao.data) : '<span class="text-muted">Nunca</span>'}</strong></div>
        </div>
      </div>

      <div class="grid-3 mt-4">
        <div class="card">
          <div class="card-title mb-2">📅 Próximos compromissos</div>
          ${proximasVisitas.length ? proximasVisitas.slice(0,3).map(v => `<div class="text-sm mb-2"><strong>${Utils.formatDate(v.data)}</strong> — ${Utils.escapeHtml(v.tipo||'Visita')}</div>`).join('') : '<div class="text-sm text-muted">Nenhum compromisso futuro agendado.</div>'}
        </div>
        <div class="card">
          <div class="card-title mb-2">📋 Planos abertos</div>
          ${planosAbertos.length ? planosAbertos.slice(0,3).map(p => `<div class="text-sm mb-2"><strong>${Utils.escapeHtml(p.titulo)}</strong> — ${p.percentualConcluido||0}%</div>`).join('') : '<div class="text-sm text-muted">Nenhum plano de ação aberto.</div>'}
        </div>
        <div class="card">
          <div class="card-title mb-2">🎫 SACs abertos</div>
          ${sacsAbertos.length ? sacsAbertos.slice(0,3).map(s => `<div class="text-sm mb-2"><strong>${Utils.escapeHtml(s.numero)}</strong> — ${Utils.escapeHtml(s.titulo)}</div>`).join('') : '<div class="text-sm text-muted">Nenhum SAC em aberto.</div>'}
        </div>
      </div>

      <div class="card mt-4">
        <div class="card-title mb-2">Evolução mensal — Farol, Risco e Health Score</div>
        ${renderComparativoMensalTable(cliente)}
      </div>
    `;
  }

  function renderComparativoMensalTable(cliente) {
    const ordenados = [...cliente.snapshots].sort((a,b)=>a.mes.localeCompare(b.mes));
    if (!ordenados.length) return '<div class="text-sm text-muted">Nenhum histórico mensal disponível.</div>';
    const rows = ordenados.map((snap, i) => {
      const { score } = Health.calcular(cliente, snap.mes);
      let tendIcon = '➡️';
      if (i > 0) {
        const prevScore = Health.calcular(cliente, ordenados[i-1].mes).score;
        if (score > prevScore) tendIcon = '📈';
        else if (score < prevScore) tendIcon = '📉';
      }
      return `<tr>
        <td class="font-semibold">${Utils.monthLabel(snap.mes)}</td>
        <td>${Utils.farolBadge(snap.farol)}</td>
        <td>${Utils.riscoBadge(snap.riscoChurn)}</td>
        <td>${healthCellHtml(score)}</td>
        <td style="font-size:16px">${tendIcon}</td>
      </tr>`;
    }).join('');
    return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Mês</th><th>Farol</th><th>Risco</th><th>Health Score</th><th>Tendência</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function renderTabAnotacoes(container, cliente) {
    const config = Storage.getConfig();
    container.innerHTML = `
      <div class="card mb-4">
        <div class="card-title mb-2">Nova anotação</div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Categoria</label><select class="form-select" id="nota-categoria">${config.categoriasAnotacao.map(c=>`<option>${c}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Autor</label><input class="form-input" id="nota-autor" value="${Utils.escapeHtml(config.usuarioAtual)}"></div>
        </div>
        <div class="form-group"><label class="form-label">Percepção do CS</label><textarea class="form-textarea" id="nota-texto" placeholder="Ex: Cliente bastante incomodado com atrasos do suporte. Renovação prevista para janeiro."></textarea></div>
        <button class="btn btn-primary" id="btn-add-nota"><i class="fa-solid fa-plus"></i> Adicionar anotação</button>
      </div>
      <div id="lista-notas">${listaAnotacoesHtml(cliente)}</div>
    `;
    Utils.qs('#btn-add-nota').addEventListener('click', () => {
      const texto = Utils.qs('#nota-texto').value.trim();
      if (!texto) return Utils.toast('Escreva o texto da anotação', 'warning');
      Storage.addAnotacao(cliente.cadastro.id, { texto, categoria: Utils.qs('#nota-categoria').value, autor: Utils.qs('#nota-autor').value });
      Utils.toast('Anotação adicionada', 'success');
      renderTabAnotacoes(container, Storage.getClienteById(cliente.cadastro.id));
    });
    Utils.qsa('[data-del-nota]', container).forEach(btn => btn.addEventListener('click', () => {
      Storage.deleteAnotacao(cliente.cadastro.id, btn.dataset.delNota);
      renderTabAnotacoes(container, Storage.getClienteById(cliente.cadastro.id));
    }));
  }

  function listaAnotacoesHtml(cliente) {
    if (!cliente.anotacoes.length) return `<div class="empty-state"><i class="fa-solid fa-note-sticky"></i><h4>Nenhuma anotação</h4><p>Registre percepções, contexto comercial ou observações importantes.</p></div>`;
    return cliente.anotacoes.map(n => `
      <div class="card mb-3">
        <div class="flex justify-between items-center">
          <span class="badge badge-outline">${Utils.escapeHtml(n.categoria)}</span>
          <div class="flex items-center gap-2">
            <span class="text-xs text-muted">${Utils.formatDate(n.data, {withTime:true})} · ${Utils.escapeHtml(n.autor)}</span>
            <button class="icon-btn btn-sm" data-del-nota="${n.id}" style="width:26px;height:26px;"><i class="fa-solid fa-trash text-xs"></i></button>
          </div>
        </div>
        <div class="text-sm mt-2" style="line-height:1.6">${Utils.escapeHtml(n.texto)}</div>
      </div>
    `).join('');
  }

  function renderTabDocumentos(container, cliente) {
    container.innerHTML = `
      <div class="card mb-4">
        <div class="card-title mb-2">Adicionar documento (metadado)</div>
        <div class="form-hint mb-2">Como o sistema é 100% local, apenas o nome/link/descrição do documento é registrado — o arquivo em si deve ser mantido no seu Drive/SharePoint.</div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Nome do documento</label><input class="form-input" id="doc-nome" placeholder="Ex: Proposta de Renovação 2026"></div>
          <div class="form-group"><label class="form-label">Link (opcional)</label><input class="form-input" id="doc-link" placeholder="https://..."></div>
        </div>
        <button class="btn btn-primary" id="btn-add-doc"><i class="fa-solid fa-plus"></i> Adicionar</button>
      </div>
      <div id="lista-docs">${listaDocumentosHtml(cliente)}</div>
    `;
    Utils.qs('#btn-add-doc').addEventListener('click', () => {
      const nome = Utils.qs('#doc-nome').value.trim();
      if (!nome) return Utils.toast('Informe o nome do documento', 'warning');
      Storage.addDocumento(cliente.cadastro.id, { nome, link: Utils.qs('#doc-link').value.trim() });
      renderTabDocumentos(container, Storage.getClienteById(cliente.cadastro.id));
    });
    Utils.qsa('[data-del-doc]', container).forEach(btn => btn.addEventListener('click', () => {
      Storage.deleteDocumento(cliente.cadastro.id, btn.dataset.delDoc);
      renderTabDocumentos(container, Storage.getClienteById(cliente.cadastro.id));
    }));
  }

  function listaDocumentosHtml(cliente) {
    if (!cliente.documentos.length) return `<div class="empty-state"><i class="fa-solid fa-paperclip"></i><h4>Nenhum documento</h4></div>`;
    return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Nome</th><th>Link</th><th>Adicionado em</th><th></th></tr></thead><tbody>
      ${cliente.documentos.map(d => `<tr><td>${Utils.escapeHtml(d.nome)}</td><td>${d.link ? `<a href="${Utils.escapeHtml(d.link)}" target="_blank">Abrir</a>` : '—'}</td><td>${Utils.formatDate(d.adicionadoEm)}</td><td><button class="icon-btn btn-sm" data-del-doc="${d.id}" style="width:26px;height:26px;"><i class="fa-solid fa-trash text-xs"></i></button></td></tr>`).join('')}
    </tbody></table></div>`;
  }

  function renderTabHistorico(container, cliente) {
    if (!cliente.historico.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-clock-rotate-left"></i><h4>Nenhum histórico</h4></div>`;
      return;
    }
    container.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Data</th><th>Usuário</th><th>Campo alterado</th><th>Valor anterior</th><th>Novo valor</th></tr></thead><tbody>
      ${cliente.historico.map(h => `<tr>
        <td>${Utils.formatDate(h.data, {withTime:true})}</td>
        <td>${Utils.escapeHtml(h.usuario)}</td>
        <td class="font-semibold">${Utils.escapeHtml(h.campo)}</td>
        <td class="cell-muted">${h.valorAnterior !== null && h.valorAnterior !== undefined ? Utils.escapeHtml(String(h.valorAnterior)) : '—'}</td>
        <td>${h.novoValor !== null && h.novoValor !== undefined ? Utils.escapeHtml(String(h.novoValor)) : '—'}</td>
      </tr>`).join('')}
    </tbody></table></div>`;
  }

  function renderTabIndicadores(container, cliente) {
    const { score, componentes } = Health.calcular(cliente);
    const labels = { financeiro: 'Financeiro', influencia: 'Influência Estratégica', sacs: 'SACs', visita: 'Última Visita', contato: 'Último Contato', proximaAcao: 'Próxima Ação', farol: 'Farol', planoAcao: 'Plano de Ação' };
    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-title mb-3">Composição do Health Score (${score})</div>
          <canvas id="chart-radar-cliente" height="260"></canvas>
        </div>
        <div class="card">
          <div class="card-title mb-3">Evolução do Health Score</div>
          <canvas id="chart-evolucao-cliente" height="260"></canvas>
        </div>
      </div>
      <div class="card mt-4">
        <div class="card-title mb-3">Detalhe por componente</div>
        ${Object.keys(componentes).map(k => `
          <div class="mb-3">
            <div class="flex justify-between text-sm mb-1"><span>${labels[k]}</span><span class="font-semibold">${Math.round(componentes[k])}</span></div>
            <div class="progress-bar"><div class="progress-bar-fill" style="width:${componentes[k]}%;background:${Utils.healthColor(componentes[k])}"></div></div>
          </div>
        `).join('')}
      </div>
    `;

    const textColor = document.documentElement.classList.contains('dark') ? '#93A0BC' : '#64748B';
    const corPrimaria = Utils.cssVar('--primary');
    new Chart(Utils.qs('#chart-radar-cliente'), {
      type: 'radar',
      data: { labels: Object.keys(componentes).map(k => labels[k]), datasets: [{ label: 'Score', data: Object.values(componentes).map(v => Math.round(v)), backgroundColor: 'rgba(5,44,101,0.2)', borderColor: corPrimaria }] },
      options: { scales: { r: { min: 0, max: 100, ticks: { color: textColor, backdropColor: 'transparent' }, grid: { color: 'rgba(148,163,184,0.2)' }, pointLabels: { color: textColor, font: { size: 11 } } } }, plugins: { legend: { display: false } } }
    });

    const evo = Health.evolucaoMensal(cliente);
    new Chart(Utils.qs('#chart-evolucao-cliente'), {
      type: 'line',
      data: { labels: evo.map(e => Utils.monthLabel(e.mes)), datasets: [{ label: 'Health Score', data: evo.map(e => e.score), borderColor: corPrimaria, backgroundColor: 'rgba(5,44,101,0.13)', fill: true, tension: 0.3 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { min:0, max:100, ticks: { color: textColor } }, x: { ticks: { color: textColor } } } }
    });
  }

  /* ---------- Modais: novo cliente / editar cadastro ---------- */

  function abrirModalNovoCliente() {
    const config = Storage.getConfig();
    Modal.open({
      title: 'Novo Cliente',
      body: `
        <div class="form-group"><label class="form-label">Nome do cliente *</label><input class="form-input" id="f-nome" placeholder="Ex: Universidade Exemplo"></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Segmento</label><select class="form-select" id="f-segmento">${config.segmentos.map(s=>`<option value="${Utils.escapeHtml(s)}">${Utils.escapeHtml(Utils.segmentoLabel(s))}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Modelo de Atendimento</label><select class="form-select" id="f-modelo">${config.modelosAtendimento.map(s=>`<option>${s}</option>`).join('')}</select></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Valor Mensal (R$)</label><input class="form-input" type="number" step="0.01" id="f-valor" placeholder="0,00"></div>
          <div class="form-group"><label class="form-label">Porte</label><select class="form-select" id="f-porte"><option>Pequeno Porte</option><option>Médio Porte</option><option>Grande Porte</option><option>Key Account</option></select></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Gerente de Contas</label><input class="form-input" id="f-gerente" placeholder="Nome do gerente"></div>
          <div class="form-group"><label class="form-label">Responsável CS</label><input class="form-input" id="f-responsavel" placeholder="A definir"></div>
        </div>
      `,
      confirmLabel: 'Criar cliente',
      onConfirm: () => {
        const nome = Utils.qs('#f-nome').value.trim();
        if (!nome) { Utils.toast('Informe o nome do cliente', 'warning'); return false; }
        const valorMensal = parseFloat(Utils.qs('#f-valor').value) || 0;
        const novo = Storage.addCliente({
          nome, segmento: Utils.qs('#f-segmento').value, modeloAtendimento: Utils.qs('#f-modelo').value,
          valorMensal, valorAnual: valorMensal * 12, porte: Utils.qs('#f-porte').value,
          gerenteContas: Utils.qs('#f-gerente').value.trim(), responsavelCS: Utils.qs('#f-responsavel').value.trim() || 'A definir',
          produto: 'Lyceum',
        });
        Utils.toast('Cliente criado com sucesso', 'success');
        App.goToCliente(novo.cadastro.id);
        return true;
      }
    });
  }

  function abrirModalEditarCadastro(cliente) {
    const c = cliente.cadastro;
    const config = Storage.getConfig();
    Modal.open({
      title: 'Editar Cadastro',
      wide: true,
      body: `
        <div class="form-row">
          <div class="form-group"><label class="form-label">Nome</label><input class="form-input" id="f-nome" value="${Utils.escapeHtml(c.nome)}"></div>
          <div class="form-group"><label class="form-label">Segmento</label><select class="form-select" id="f-segmento">${config.segmentos.map(s=>`<option value="${Utils.escapeHtml(s)}" ${s===c.segmento?'selected':''}>${Utils.escapeHtml(Utils.segmentoLabel(s))}</option>`).join('')}</select></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Valor Mensal (R$)</label><input class="form-input" type="number" step="0.01" id="f-valor" value="${c.valorMensal}"></div>
          <div class="form-group"><label class="form-label">Modelo de Atendimento</label><select class="form-select" id="f-modelo">${config.modelosAtendimento.map(s=>`<option ${s===c.modeloAtendimento?'selected':''}>${s}</option>`).join('')}</select></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Gerente de Contas</label><input class="form-input" id="f-gerente" value="${Utils.escapeHtml(c.gerenteContas||'')}"></div>
          <div class="form-group"><label class="form-label">Responsável CS</label><input class="form-input" id="f-responsavel" value="${Utils.escapeHtml(c.responsavelCS||'')}"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Porte</label><select class="form-select" id="f-porte"><option ${c.porte==='Pequeno Porte'?'selected':''}>Pequeno Porte</option><option ${c.porte==='Médio Porte'?'selected':''}>Médio Porte</option><option ${c.porte==='Grande Porte'?'selected':''}>Grande Porte</option><option ${c.porte==='Key Account'?'selected':''}>Key Account</option></select></div>
          <div class="form-group"><label class="form-label">Frequência de Contato</label><select class="form-select" id="f-freq"><option ${c.frequenciaContato==='Mensal'?'selected':''}>Mensal</option><option ${c.frequenciaContato==='Trimestral'?'selected':''}>Trimestral</option><option ${c.frequenciaContato==='Semestral'?'selected':''}>Semestral</option><option ${c.frequenciaContato==='Anual'?'selected':''}>Anual</option></select></div>
        </div>
        <div class="checkbox-row"><input type="checkbox" id="f-ativo" ${c.ativo?'checked':''}> <span class="text-sm">Cliente ativo na carteira</span></div>
      `,
      confirmLabel: 'Salvar alterações',
      onConfirm: () => {
        const valorMensal = parseFloat(Utils.qs('#f-valor').value) || 0;
        Storage.updateCadastro(c.id, {
          nome: Utils.qs('#f-nome').value.trim(),
          segmento: Utils.qs('#f-segmento').value,
          valorMensal, valorAnual: valorMensal * 12,
          modeloAtendimento: Utils.qs('#f-modelo').value,
          gerenteContas: Utils.qs('#f-gerente').value.trim(),
          responsavelCS: Utils.qs('#f-responsavel').value.trim(),
          porte: Utils.qs('#f-porte').value,
          frequenciaContato: Utils.qs('#f-freq').value,
          ativo: Utils.qs('#f-ativo').checked,
        });
        Utils.toast('Cadastro atualizado', 'success');
        App.renderRoute('cliente', { id: c.id, tab: 'resumo' });
        return true;
      }
    });
  }

  /* ---------- Modal: Editar Informações Comerciais (Sprint v0.8.0) ----------
     Separado do modal de "Editar cadastro" (que já cobre segmento, valor,
     gerente/responsável, porte) para manter cada modal focado e a UX
     limpa — mesmo princípio já usado em Sinais de Risco (edição e
     encerramento em modais distintos). */

  function abrirModalInfoComercial(cliente) {
    const c = cliente.cadastro;
    const config = Storage.getConfig();
    const licenciamento = c.licenciamento && c.licenciamento.length ? c.licenciamento[0] : { tipo: 'Alunos', quantidade: '' };
    const contrato = c.contrato || {};

    Modal.open({
      title: 'Editar Informações Comerciais',
      wide: true,
      body: `
        <div class="card-title mb-2" style="font-size:12.5px;">Informações Gerais</div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Nome oficial</label><input class="form-input" id="f-nome-oficial" value="${Utils.escapeHtml(c.nomeOficial||'')}" placeholder="Razão social completa"></div>
          <div class="form-group"><label class="form-label">Nome curto</label><input class="form-input" id="f-nome-curto" value="${Utils.escapeHtml(c.nomeCurto||'')}" placeholder="Versão compacta p/ espaços reduzidos (gráficos, notificações)"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Sigla</label><input class="form-input" id="f-sigla" value="${Utils.escapeHtml(c.sigla||'')}" placeholder="Ex: UFRJ"></div>
          <div class="form-group"><label class="form-label">Cidade</label><input class="form-input" id="f-cidade" value="${Utils.escapeHtml(c.cidade||'')}"></div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">UF</label>
            <select class="form-select" id="f-uf">
              <option value="">Não definido</option>
              ${config.ufsBrasil.map(u => `<option value="${u}" ${u===c.uf?'selected':''}>${u}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Modelo *</label>
            <select class="form-select" id="f-modelo-implantacao">
              <option value="">Não definido</option>
              ${config.modelosImplantacao.map(m => `<option value="${Utils.escapeHtml(m)}" ${m===c.modelo?'selected':''}>${Utils.escapeHtml(m)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="divider"></div>
        <div class="card-title mb-2" style="font-size:12.5px;">Licenciamento</div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Alunos contratados</label><input class="form-input" type="number" min="0" id="f-qtd-alunos" value="${licenciamento.quantidade}" placeholder="0"></div>
        </div>
        <div class="divider"></div>
        <div class="card-title mb-2" style="font-size:12.5px;">Contrato</div>
        <div class="text-xs text-muted mb-2">Este bloco não substitui o CRM nem o ERP — serve apenas para dar contexto ao Customer Success.</div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-select" id="f-contrato-status">
              <option value="">Não definido</option>
              ${config.statusContrato.map(s => `<option value="${Utils.escapeHtml(s)}" ${s===contrato.status?'selected':''}>${Utils.escapeHtml(s)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Próxima renovação</label><input class="form-input" type="date" id="f-proxima-renovacao" value="${contrato.proximaRenovacao||''}"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Início da vigência</label><input class="form-input" type="date" id="f-vigencia-inicio" value="${contrato.dataInicioVigencia||''}"></div>
          <div class="form-group"><label class="form-label">Fim da vigência</label><input class="form-input" type="date" id="f-vigencia-fim" value="${contrato.dataFimVigencia||''}"></div>
        </div>
        <div class="form-group"><label class="form-label">Observações</label><textarea class="form-textarea" id="f-contrato-obs" style="min-height:60px">${Utils.escapeHtml(contrato.observacoes||'')}</textarea></div>
      `,
      confirmLabel: 'Salvar informações',
      onConfirm: () => {
        const modelo = Utils.qs('#f-modelo-implantacao').value || null;
        const qtdAlunos = Utils.qs('#f-qtd-alunos').value;
        const licenciamentoNovo = qtdAlunos !== '' ? [{ tipo: 'Alunos', quantidade: parseInt(qtdAlunos, 10) || 0 }] : [];
        const contratoNovo = {
          status: Utils.qs('#f-contrato-status').value || null,
          dataInicioVigencia: Utils.qs('#f-vigencia-inicio').value || null,
          dataFimVigencia: Utils.qs('#f-vigencia-fim').value || null,
          proximaRenovacao: Utils.qs('#f-proxima-renovacao').value || null,
          observacoes: Utils.qs('#f-contrato-obs').value.trim() || null,
        };
        Storage.updateCadastro(c.id, {
          nomeOficial: Utils.qs('#f-nome-oficial').value.trim() || null,
          nomeCurto: Utils.qs('#f-nome-curto').value.trim() || null,
          sigla: Utils.qs('#f-sigla').value.trim() || null,
          cidade: Utils.qs('#f-cidade').value.trim() || null,
          uf: Utils.qs('#f-uf').value || null,
          modelo,
          licenciamento: licenciamentoNovo,
          contrato: contratoNovo,
        });
        Utils.toast('Informações comerciais atualizadas', 'success');
        App.renderRoute('cliente', { id: c.id, tab: 'resumo' });
        return true;
      }
    });
  }

  /* ---------- Modal: Gerenciar Soluções (Sprint v0.8.0) ----------
     Checkboxes por categoria, alimentadas pelo Catálogo de Soluções
     (Configurações → Catálogo de Soluções). Cadastrar uma solução nova lá
     a torna disponível aqui automaticamente, para qualquer cliente, sem
     alteração de código — exatamente como pedido. */

  function abrirModalSolucoes(cliente) {
    const c = cliente.cadastro;
    const servicos = SolucaoService.listarServicos();
    const solucoes = SolucaoService.listarSolucoesProduto();
    const servicosAtuais = new Set(c.servicosContratados || []);
    const solucoesAtuais = new Set(c.solucoesContratadas || []);

    const porCategoria = {};
    solucoes.forEach(s => { porCategoria[s.categoria] = porCategoria[s.categoria] || []; porCategoria[s.categoria].push(s); });

    Modal.open({
      title: 'Gerenciar Soluções Contratadas',
      wide: true,
      body: `
        <div class="card-title mb-2" style="font-size:12.5px;">Serviços</div>
        ${servicos.length ? servicos.map(s => `<label class="checkbox-row"><input type="checkbox" data-servico="${s.id}" ${servicosAtuais.has(s.id)?'checked':''}> <span class="text-sm">${Utils.escapeHtml(s.nome)}</span></label>`).join('') : `<div class="text-sm text-muted mb-2">Nenhum serviço cadastrado no catálogo ainda.</div>`}
        <div class="divider"></div>
        ${Object.keys(porCategoria).length ? Object.keys(porCategoria).map(cat => `
          <div class="card-title mb-2" style="font-size:12.5px;">${Utils.escapeHtml(cat)}s</div>
          ${porCategoria[cat].map(s => `<label class="checkbox-row"><input type="checkbox" data-solucao="${s.id}" ${solucoesAtuais.has(s.id)?'checked':''}> <span class="text-sm">${Utils.escapeHtml(s.nome)}</span></label>`).join('')}
        `).join('') : `<div class="text-sm text-muted">Nenhuma solução de produto cadastrada no catálogo ainda.</div>`}
        <div class="text-xs text-faint mt-3"><i class="fa-solid fa-circle-info"></i> Para cadastrar novos serviços ou soluções, use Configurações → Catálogo de Soluções.</div>
      `,
      confirmLabel: 'Salvar soluções',
      onConfirm: () => {
        const servicosSelecionados = Utils.qsa('[data-servico]:checked').map(el => el.dataset.servico);
        const solucoesSelecionadas = Utils.qsa('[data-solucao]:checked').map(el => el.dataset.solucao);
        Storage.updateCadastro(c.id, {
          servicosContratados: servicosSelecionados,
          solucoesContratadas: solucoesSelecionadas,
        });
        Utils.toast('Soluções contratadas atualizadas', 'success');
        App.renderRoute('cliente', { id: c.id, tab: 'resumo' });
        return true;
      }
    });
  }

  return { renderCarteira, renderPerfil, abrirModalNovoCliente, healthCellHtml };
})();
