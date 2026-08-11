/* ==========================================================================
   agenda.js — Agenda: hoje, semana, mês, próximas visitas e ações
   ========================================================================== */

const Agenda = (() => {

  function render(root) {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    const hoje = new Date(); hoje.setHours(0,0,0,0);
    const fimSemana = Utils.addDays(hoje, 7);
    const fimMes = Utils.addDays(hoje, 30);

    let visitasFuturas = [];
    clientes.forEach(c => (c.visitas || []).forEach(v => {
      const d = new Date(v.data);
      if (d >= hoje) visitasFuturas.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome }, v));
    }));
    visitasFuturas.sort((a, b) => new Date(a.data) - new Date(b.data));

    const hojeISO = Utils.formatDateISO(hoje);
    const visitasHoje = visitasFuturas.filter(v => v.data === hojeISO);
    const visitasSemana = visitasFuturas.filter(v => new Date(v.data) <= fimSemana);
    const visitasMes = visitasFuturas.filter(v => new Date(v.data) <= fimMes);

    const semContato = clientes.filter(c => { const d = Insights.diasSemContato(c); return d !== null && d > 60; });
    const semVisitaLonga = clientes.filter(c => { const d = Insights.diasSemVisita(c); return d !== null && d > 150; });

    const planosVencidos = [];
    clientes.forEach(c => (c.planos || []).forEach(p => {
      if (p.status !== 'Concluído' && p.prazo && Utils.daysBetween(p.prazo) > 0) planosVencidos.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome }, p));
    }));

    const revisoesRisco = [];
    clientes.forEach(c => RiscoService.listarAtivosPorCliente(c).forEach(s => {
      if (s.dataRevisao) revisoesRisco.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome }, s));
    }));
    revisoesRisco.sort((a, b) => new Date(a.dataRevisao) - new Date(b.dataRevisao));
    const revisoesVencidas = revisoesRisco.filter(s => Utils.daysBetween(s.dataRevisao) > 0);

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Agenda</h1><div class="page-subtitle">${Utils.formatDate(hoje, { weekday: true })}</div></div>
      </div>

      <div class="tabs" id="agenda-tabs">
        <button class="tab-btn active" data-view="hoje">Hoje (${visitasHoje.length})</button>
        <button class="tab-btn" data-view="semana">Esta semana (${visitasSemana.length})</button>
        <button class="tab-btn" data-view="mes">Este mês (${visitasMes.length})</button>
        <button class="tab-btn" data-view="acoes">Próximas ações</button>
        <button class="tab-btn" data-view="riscos">Revisão de riscos (${revisoesRisco.length})</button>
        <button class="tab-btn" data-view="vencidos">Clientes vencidos/atrasados</button>
      </div>

      <div id="agenda-content"></div>
    `;

    const contentEl = Utils.qs('#agenda-content');
    function draw(view) {
      Utils.qsa('.tab-btn', root).forEach(b => b.classList.toggle('active', b.dataset.view === view));
      if (view === 'hoje') contentEl.innerHTML = listaVisitas(visitasHoje, 'Nenhuma visita agendada para hoje.');
      else if (view === 'semana') contentEl.innerHTML = listaVisitas(visitasSemana, 'Nenhuma visita agendada para esta semana.');
      else if (view === 'mes') contentEl.innerHTML = listaVisitas(visitasMes, 'Nenhuma visita agendada para este mês.');
      else if (view === 'acoes') contentEl.innerHTML = listaProximasAcoes(clientes);
      else if (view === 'riscos') contentEl.innerHTML = listaRevisoesRisco(revisoesRisco);
      else if (view === 'vencidos') contentEl.innerHTML = listaVencidos(semContato, semVisitaLonga, planosVencidos);
      Utils.qsa('[data-goto]', contentEl).forEach(el => el.addEventListener('click', () => App.goToCliente(el.dataset.goto, el.dataset.tab || 'resumo', el.dataset.item)));
    }
    Utils.qsa('.tab-btn', root).forEach(b => b.addEventListener('click', () => draw(b.dataset.view)));
    draw('hoje');
  }

  function listaRevisoesRisco(revisoes) {
    if (!revisoes.length) return `<div class="empty-state"><i class="fa-solid fa-calendar-check"></i><h4>Nenhuma revisão pendente</h4><p>Sinais de risco com data de revisão prevista aparecerão aqui.</p></div>`;
    const mapaGravidade = { 'Crítica': { bg: '#450A0A', text: '#FCA5A5' }, 'Alta': { bg: '#FFEDD5', text: '#9A3412' }, 'Média': { bg: '#FEF9C3', text: '#854D0E' }, 'Baixa': { bg: '#F1F5F9', text: '#475569' } };
    return revisoes.map(s => {
      const vencida = Utils.daysBetween(s.dataRevisao) > 0;
      const c = mapaGravidade[s.gravidade] || mapaGravidade['Baixa'];
      return `<div class="list-item" style="cursor:pointer" data-goto="${s.clienteId}" data-tab="riscos" data-item="${s.id}">
        <div class="avatar sm">${Utils.initials(s.clienteNome)}</div>
        <div style="flex:1;min-width:0;">
          <div class="font-semibold text-sm">${Utils.escapeHtml(s.clienteNome)} — ${Utils.escapeHtml(s.categoria)}</div>
          <div class="text-xs ${vencida ? '' : 'text-muted'}" style="${vencida ? 'color:var(--vermelho);font-weight:600;' : ''}">Revisão prevista: ${Utils.formatDate(s.dataRevisao)} ${vencida ? '(vencida)' : ''}</div>
        </div>
        <span class="badge" style="background:${c.bg};color:${c.text}">${Utils.escapeHtml(s.gravidade)}</span>
      </div>`;
    }).join('');
  }

  function listaVisitas(visitas, emptyMsg) {
    if (!visitas.length) return `<div class="empty-state"><i class="fa-solid fa-calendar-check"></i><h4>Tudo livre</h4><p>${emptyMsg}</p></div>`;
    // agrupa por data
    const grupos = {};
    visitas.forEach(v => { grupos[v.data] = grupos[v.data] || []; grupos[v.data].push(v); });
    return Object.keys(grupos).sort().map(data => `
      <div class="card mb-3">
        <div class="card-title mb-2">${Utils.formatDate(data, { weekday: true })}</div>
        ${grupos[data].map(v => `
          <div class="list-item" style="cursor:pointer" data-goto="${v.clienteId}" data-tab="visitas" data-item="${v.id}">
            <div class="avatar sm">${Utils.initials(v.clienteNome)}</div>
            <div style="flex:1;min-width:0;">
              <div class="font-semibold text-sm">${Utils.escapeHtml(v.clienteNome)}</div>
              <div class="text-xs text-muted">${Utils.escapeHtml(v.tipo||'Visita')} · ${Utils.escapeHtml(v.modalidade||'')}</div>
            </div>
            <span class="badge badge-outline">${Utils.escapeHtml(v.modalidade||'—')}</span>
          </div>
        `).join('')}
      </div>
    `).join('');
  }

  function listaProximasAcoes(clientes) {
    const comAcao = clientes.filter(c => { const s = Storage.getUltimoSnapshot(c); return s && s.proximaAcao; });
    if (!comAcao.length) return `<div class="empty-state"><i class="fa-solid fa-clipboard-list"></i><h4>Nenhuma ação definida</h4></div>`;
    const grupos = {};
    comAcao.forEach(c => {
      const s = Storage.getUltimoSnapshot(c);
      grupos[s.proximaAcao] = grupos[s.proximaAcao] || [];
      grupos[s.proximaAcao].push(c);
    });
    return Object.keys(grupos).map(acao => `
      <div class="card mb-3">
        <div class="card-title mb-2">${Utils.escapeHtml(acao)} <span class="badge badge-outline">${grupos[acao].length}</span></div>
        ${grupos[acao].map(c => `
          <div class="list-item" style="cursor:pointer" data-goto="${c.cadastro.id}">
            <div class="avatar sm">${Utils.initials(c.cadastro.nome)}</div>
            <div style="flex:1;min-width:0;"><div class="font-semibold text-sm">${Utils.escapeHtml(c.cadastro.nome)}</div></div>
            ${Utils.farolBadge(Storage.getUltimoSnapshot(c)?.farol)}
          </div>
        `).join('')}
      </div>
    `).join('');
  }

  function listaVencidos(semContato, semVisita, planosVencidos) {
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-title mb-2">📨 Sem contato há mais de 60 dias (${semContato.length})</div>
          ${semContato.length ? semContato.map(c => clienteMiniRow(c)).join('') : `<div class="text-sm text-muted">Nenhum cliente nessa condição.</div>`}
        </div>
        <div class="card">
          <div class="card-title mb-2">📅 Sem visita há mais de 150 dias (${semVisita.length})</div>
          ${semVisita.length ? semVisita.map(c => clienteMiniRow(c)).join('') : `<div class="text-sm text-muted">Nenhum cliente nessa condição.</div>`}
        </div>
      </div>
      <div class="card mt-4">
        <div class="card-title mb-2">📋 Planos de ação vencidos (${planosVencidos.length})</div>
        ${planosVencidos.length ? planosVencidos.map(p => `
          <div class="list-item" style="cursor:pointer" data-goto="${p.clienteId}" data-tab="planos" data-item="${p.id}">
            <i class="fa-solid fa-circle-exclamation" style="color:var(--vermelho);margin-top:2px;"></i>
            <div style="flex:1;min-width:0;"><div class="font-semibold text-sm">${Utils.escapeHtml(p.titulo)}</div><div class="text-xs text-muted">${Utils.escapeHtml(p.clienteNome)} · venceu em ${Utils.formatDate(p.prazo)}</div></div>
          </div>
        `).join('') : `<div class="text-sm text-muted">Nenhum plano vencido.</div>`}
      </div>
    `;
  }

  function clienteMiniRow(c) {
    return `<div class="list-item" style="cursor:pointer" data-goto="${c.cadastro.id}">
      <div class="avatar sm">${Utils.initials(c.cadastro.nome)}</div>
      <div style="flex:1;min-width:0;"><div class="font-semibold text-sm">${Utils.escapeHtml(c.cadastro.nome)}</div></div>
      ${Utils.farolBadge(Storage.getUltimoSnapshot(c)?.farol)}
    </div>`;
  }

  return { render };
})();
