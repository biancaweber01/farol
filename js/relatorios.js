/* ==========================================================================
   relatorios.js — Relatórios gerados automaticamente
   ========================================================================== */

const Relatorios = (() => {

  const DEFINICOES = [
    { id: 'por-gerente', label: 'Carteira por Gerente', icon: 'fa-user-tie' },
    { id: 'por-cs', label: 'Carteira por Responsável CS', icon: 'fa-headset' },
    { id: 'por-health', label: 'Carteira por Health Score', icon: 'fa-heart-pulse' },
    { id: 'por-farol', label: 'Carteira por Farol', icon: 'fa-traffic-light' },
    { id: 'sem-visita', label: 'Clientes sem Visita', icon: 'fa-person-circle-xmark' },
    { id: 'sem-acao', label: 'Clientes sem Próxima Ação', icon: 'fa-clipboard-question' },
    { id: 'sem-contato', label: 'Clientes sem Contato', icon: 'fa-comment-slash' },
    { id: 'em-risco', label: 'Clientes em Risco', icon: 'fa-triangle-exclamation' },
    { id: 'criticos', label: 'Clientes Críticos', icon: 'fa-fire' },
    { id: 'estrategicos', label: 'Clientes Estratégicos', icon: 'fa-star' },
    { id: 'receita-carteira', label: 'Receita por Carteira', icon: 'fa-sack-dollar' },
    { id: 'receita-gerente', label: 'Receita por Gerente', icon: 'fa-chart-column' },
  ];

  function render(root) {
    root.innerHTML = `
      <div class="page-header"><div><h1>Relatórios</h1><div class="page-subtitle">Relatórios gerados automaticamente a partir dos dados atuais da carteira</div></div></div>
      <div class="kpi-grid" id="relatorios-grid">
        ${DEFINICOES.map(d => `
          <div class="kpi-card" style="cursor:pointer" data-rel="${d.id}">
            <div class="kpi-label"><i class="fa-solid ${d.icon}"></i> ${d.label}</div>
            <div class="text-xs text-muted mt-2">Clique para gerar</div>
          </div>
        `).join('')}
      </div>
      <div id="relatorio-resultado"></div>
    `;
    Utils.qsa('[data-rel]', root).forEach(card => card.addEventListener('click', () => gerar(card.dataset.rel)));
  }

  function gerar(id) {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    const resultEl = Utils.qs('#relatorio-resultado');
    const def = DEFINICOES.find(d => d.id === id);
    let rows = [];

    switch (id) {
      case 'por-gerente': rows = agrupar(clientes, c => c.cadastro.gerenteContas || 'Não definido'); break;
      case 'por-cs': rows = agrupar(clientes, c => c.cadastro.responsavelCS || 'A definir'); break;
      case 'por-health': rows = agrupar(clientes, c => Health.classificar(Health.calcular(c).score)); break;
      case 'por-farol': rows = agrupar(clientes, c => Storage.getUltimoSnapshot(c)?.farol || 'Não classificado'); break;
      case 'sem-visita': return renderListaClientes(resultEl, def, clientes.filter(c => Insights.diasSemVisita(c) === null || Insights.diasSemVisita(c) > 120));
      case 'sem-acao': return renderListaClientes(resultEl, def, clientes.filter(c => { const s = Storage.getUltimoSnapshot(c); return !s || !s.proximaAcao; }));
      case 'sem-contato': return renderListaClientes(resultEl, def, clientes.filter(c => { const d = Insights.diasSemContato(c); return d === null || d > 60; }));
      case 'em-risco': return renderListaClientes(resultEl, def, clientes.filter(c => { const s = Storage.getUltimoSnapshot(c); return s && (s.riscoChurn === 'Alto' || s.riscoChurn === 'Crítico'); }));
      case 'criticos': return renderListaClientes(resultEl, def, clientes.filter(c => { const s = Storage.getUltimoSnapshot(c); return s && (s.farol === 'Vermelho' || s.farol === 'Crítico'); }));
      case 'estrategicos': return renderListaClientes(resultEl, def, clientes.filter(c => c.cadastro.segmento === 'Estratégico'));
      case 'receita-carteira': return renderReceitaTotal(resultEl, clientes);
      case 'receita-gerente': rows = agruparReceita(clientes, c => c.cadastro.gerenteContas || 'Não definido'); break;
    }

    resultEl.innerHTML = `
      <div class="card mt-4">
        <div class="flex justify-between items-center mb-3">
          <div class="card-title">${def.label}</div>
          <button class="btn btn-secondary btn-sm" id="btn-export-rel"><i class="fa-solid fa-file-csv"></i> Exportar CSV</button>
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>${id.startsWith('receita') ? 'Gerente' : 'Grupo'}</th><th>Quantidade</th>${id.startsWith('receita') ? '<th>Receita Mensal</th>' : ''}</tr></thead>
          <tbody>${rows.map(r => `<tr><td class="font-semibold">${Utils.escapeHtml(r.grupo)}</td><td>${r.qtd}</td>${id.startsWith('receita') ? `<td>${Utils.formatCurrency(r.receita)}</td>` : ''}</tr>`).join('')}</tbody>
        </table></div>
      </div>
    `;
    Utils.qs('#btn-export-rel').addEventListener('click', () => {
      Utils.downloadCSV(rows.map(r => ({ Grupo: r.grupo, Quantidade: r.qtd, Receita: r.receita || '' })), `relatorio_${id}.csv`);
    });
  }

  function agrupar(clientes, fn) {
    const map = {};
    clientes.forEach(c => { const k = fn(c); map[k] = (map[k]||0)+1; });
    return Object.keys(map).sort((a,b)=>map[b]-map[a]).map(k => ({ grupo: k, qtd: map[k] }));
  }

  function agruparReceita(clientes, fn) {
    const map = {};
    clientes.forEach(c => { const k = fn(c); if (!map[k]) map[k] = { qtd: 0, receita: 0 }; map[k].qtd++; map[k].receita += c.cadastro.valorMensal||0; });
    return Object.keys(map).sort((a,b)=>map[b].receita-map[a].receita).map(k => ({ grupo: k, qtd: map[k].qtd, receita: map[k].receita }));
  }

  function renderListaClientes(resultEl, def, clientes) {
    resultEl.innerHTML = `
      <div class="card mt-4">
        <div class="flex justify-between items-center mb-3">
          <div class="card-title">${def.label} (${clientes.length})</div>
          <button class="btn btn-secondary btn-sm" id="btn-export-rel-lista"><i class="fa-solid fa-file-csv"></i> Exportar CSV</button>
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Cliente</th><th>Gerente</th><th>Responsável CS</th><th>Valor Mensal</th><th>Farol</th></tr></thead>
          <tbody>${clientes.length ? clientes.map(c => {
            const snap = Storage.getUltimoSnapshot(c);
            return `<tr data-goto="${c.cadastro.id}"><td class="cell-name">${Utils.escapeHtml(c.cadastro.nome)}</td><td>${Utils.escapeHtml(c.cadastro.gerenteContas||'—')}</td><td>${Utils.escapeHtml(c.cadastro.responsavelCS||'—')}</td><td>${Utils.formatCurrency(c.cadastro.valorMensal)}</td><td>${snap?Utils.farolBadge(snap.farol):'—'}</td></tr>`;
          }).join('') : `<tr><td colspan="5"><div class="empty-state"><i class="fa-solid fa-circle-check"></i><h4>Nenhum cliente nessa condição</h4></div></td></tr>`}</tbody>
        </table></div>
      </div>
    `;
    Utils.qsa('[data-goto]', resultEl).forEach(tr => tr.addEventListener('click', () => App.goToCliente(tr.dataset.goto)));
    Utils.qs('#btn-export-rel-lista')?.addEventListener('click', () => {
      Utils.downloadCSV(clientes.map(c => ({ Cliente: c.cadastro.nome, Gerente: c.cadastro.gerenteContas, ResponsavelCS: c.cadastro.responsavelCS, ValorMensal: c.cadastro.valorMensal })), 'relatorio.csv');
    });
  }

  function renderReceitaTotal(resultEl, clientes) {
    const total = clientes.reduce((a,c)=>a+(c.cadastro.valorMensal||0),0);
    const porSegmento = agruparReceita(clientes, c => c.cadastro.segmento || 'Não definido');
    resultEl.innerHTML = `
      <div class="card mt-4">
        <div class="card-title mb-3">Receita por Carteira</div>
        <div class="kpi-value mb-3">${Utils.formatCurrency(total)} <span class="text-sm text-muted">/ mês</span></div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Segmento</th><th>Quantidade</th><th>Receita Mensal</th><th>% do total</th></tr></thead>
        <tbody>${porSegmento.map(r => `<tr><td class="font-semibold">${Utils.escapeHtml(r.grupo)}</td><td>${r.qtd}</td><td>${Utils.formatCurrency(r.receita)}</td><td>${Utils.formatPercent(r.receita/total*100)}</td></tr>`).join('')}</tbody></table></div>
      </div>
    `;
  }

  return { render };
})();
