/* ==========================================================================
   farol.js — "Farol da Carteira": módulo central de evolução mensal
   ========================================================================== */

const Farol = (() => {

  let chart = null;

  function render(root) {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    const meses = Storage.getMesesDisponiveis();
    const ultimoMes = meses[meses.length - 1];

    const melhoraram = [], pioraram = [], estaveis = [];
    clientes.forEach(c => {
      const ordenados = [...c.snapshots].sort((a,b)=>a.mes.localeCompare(b.mes));
      if (ordenados.length < 2) { estaveis.push(c); return; }
      const ordem = ['Verde','Amarelo','Vermelho','Crítico'];
      const atual = ordem.indexOf(ordenados[ordenados.length-1].farol);
      const anterior = ordem.indexOf(ordenados[ordenados.length-2].farol);
      if (atual < anterior) melhoraram.push(c);
      else if (atual > anterior) pioraram.push(c);
      else estaveis.push(c);
    });

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Farol da Carteira</h1><div class="page-subtitle">Evolução mensal do farol, comparativos e percepções de CS · ${meses.length} meses de histórico</div></div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">📈 Melhoraram</div><div class="kpi-value" style="color:var(--verde)">${melhoraram.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">📉 Pioraram</div><div class="kpi-value" style="color:var(--vermelho)">${pioraram.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">➡️ Estáveis</div><div class="kpi-value">${estaveis.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Último mês analisado</div><div class="kpi-value" style="font-size:18px">${Utils.monthLabel(ultimoMes)}</div></div>
      </div>

      <div class="card mb-4">
        <div class="card-title mb-3">Evolução mensal do farol — carteira completa</div>
        <canvas id="chart-farol-evolucao" height="90"></canvas>
      </div>

      <div class="table-toolbar">
        <div class="search-input-wrap"><i class="fa-solid fa-magnifying-glass"></i><input class="form-input" style="width:260px" id="farol-search" placeholder="Buscar cliente..."></div>
        <select class="form-select" id="farol-filtro-tendencia" style="width:auto">
          <option value="">Todas as tendências</option>
          <option value="piorou">📉 Pioraram</option>
          <option value="melhorou">📈 Melhoraram</option>
          <option value="estavel">➡️ Estáveis</option>
        </select>
      </div>

      <div class="table-wrap" id="farol-table-wrap"></div>
    `;

    drawEvolucaoChart(clientes, meses);
    drawTable(root, clientes, meses);

    Utils.qs('#farol-search').addEventListener('input', Utils.debounce(() => drawTable(root, clientes, meses), 180));
    Utils.qs('#farol-filtro-tendencia').addEventListener('change', () => drawTable(root, clientes, meses));
  }

  function drawEvolucaoChart(clientes, meses) {
    const dados = meses.map(mes => {
      const snaps = clientes.map(c => Storage.getSnapshot(c, mes)).filter(Boolean);
      return {
        mes,
        verde: snaps.filter(s => s.farol === 'Verde').length,
        amarelo: snaps.filter(s => s.farol === 'Amarelo').length,
        vermelho: snaps.filter(s => s.farol === 'Vermelho').length,
        critico: snaps.filter(s => s.farol === 'Crítico').length,
      };
    });
    const textColor = document.documentElement.classList.contains('dark') ? '#93A0BC' : '#64748B';
    if (chart) chart.destroy();
    chart = new Chart(Utils.qs('#chart-farol-evolucao'), {
      type: 'bar',
      data: {
        labels: dados.map(d => Utils.monthLabel(d.mes)),
        datasets: [
          { label: 'Verde', data: dados.map(d=>d.verde), backgroundColor: '#16A34A' },
          { label: 'Amarelo', data: dados.map(d=>d.amarelo), backgroundColor: '#EAB308' },
          { label: 'Vermelho', data: dados.map(d=>d.vermelho), backgroundColor: '#DC2626' },
          { label: 'Crítico', data: dados.map(d=>d.critico), backgroundColor: '#7F1D1D' },
        ]
      },
      options: {
        plugins: { legend: { labels: { color: textColor } } },
        scales: { x: { stacked: true, ticks: { color: textColor } }, y: { stacked: true, ticks: { color: textColor } } }
      }
    });
  }

  function drawTable(root, clientes, meses) {
    const q = (Utils.qs('#farol-search')?.value || '').toLowerCase();
    const filtroTend = Utils.qs('#farol-filtro-tendencia')?.value || '';

    let rows = clientes.map(c => {
      const ordenados = [...c.snapshots].sort((a,b)=>a.mes.localeCompare(b.mes));
      const ordem = ['Verde','Amarelo','Vermelho','Crítico'];
      let tendencia = 'estavel';
      if (ordenados.length >= 2) {
        const atual = ordem.indexOf(ordenados[ordenados.length-1].farol);
        const anterior = ordem.indexOf(ordenados[ordenados.length-2].farol);
        if (atual < anterior) tendencia = 'melhorou';
        else if (atual > anterior) tendencia = 'piorou';
      }
      return { cliente: c, ordenados, tendencia };
    });

    if (q) rows = rows.filter(r => r.cliente.cadastro.nome.toLowerCase().includes(q));
    if (filtroTend) rows = rows.filter(r => r.tendencia === filtroTend);

    const wrap = Utils.qs('#farol-table-wrap', root);
    wrap.innerHTML = `
      <table class="data-table">
        <thead><tr><th>Cliente</th>${meses.map(m => `<th>${Utils.monthLabel(m)}</th>`).join('')}<th>Tendência</th><th>Risco de Churn</th></tr></thead>
        <tbody>
          ${rows.length ? rows.map(r => `
            <tr data-goto="${r.cliente.cadastro.id}">
              <td class="cell-name">${Utils.escapeHtml(r.cliente.cadastro.nome)}</td>
              ${meses.map(m => { const s = Storage.getSnapshot(r.cliente, m); return `<td>${s ? Utils.farolBadge(s.farol) : '<span class="cell-muted">—</span>'}</td>`; }).join('')}
              <td style="font-size:16px">${r.tendencia==='melhorou'?'📈':r.tendencia==='piorou'?'📉':'➡️'}</td>
              <td>${r.ordenados.length ? Utils.riscoBadge(r.ordenados[r.ordenados.length-1].riscoChurn) : '<span class="cell-muted">—</span>'}</td>
            </tr>
          `).join('') : `<tr><td colspan="${meses.length+3}"><div class="empty-state"><i class="fa-solid fa-magnifying-glass"></i><h4>Nenhum resultado</h4></div></td></tr>`}
        </tbody>
      </table>
    `;
    Utils.qsa('tr[data-goto]', wrap).forEach(tr => tr.addEventListener('click', () => App.goToCliente(tr.dataset.goto)));
  }

  return { render };
})();
