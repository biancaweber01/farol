/* ==========================================================================
   health-ui.js — Tela dedicada de Health Score (ranking + distribuição)
   ========================================================================== */

const HealthUI = (() => {

  function render(root) {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    const scored = clientes.map(c => ({ cliente: c, ...Health.calcular(c) })).sort((a,b) => a.score - b.score);

    const media = scored.length ? Math.round(scored.reduce((a,s)=>a+s.score,0)/scored.length) : 0;
    const saudaveis = scored.filter(s=>s.score>=76).length;
    const atencao = scored.filter(s=>s.score>=51&&s.score<76).length;
    const risco = scored.filter(s=>s.score>=26&&s.score<51).length;
    const criticos = scored.filter(s=>s.score<26).length;

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Health Score</h1><div class="page-subtitle">Motor inteligente de saúde da carteira · média atual: <strong>${media}</strong></div></div>
        <div class="page-header-actions"><button class="btn btn-secondary" id="btn-ver-pesos"><i class="fa-solid fa-sliders"></i> Ver pesos</button></div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">🟢 Saudável (76-100)</div><div class="kpi-value" style="color:var(--verde)">${saudaveis}</div></div>
        <div class="kpi-card"><div class="kpi-label">🟡 Atenção (51-75)</div><div class="kpi-value" style="color:#84CC16">${atencao}</div></div>
        <div class="kpi-card"><div class="kpi-label">🟠 Risco (26-50)</div><div class="kpi-value" style="color:var(--amarelo)">${risco}</div></div>
        <div class="kpi-card"><div class="kpi-label">🔴 Crítico (0-25)</div><div class="kpi-value" style="color:var(--vermelho)">${criticos}</div></div>
      </div>

      <div class="card">
        <div class="card-title mb-3">Ranking completo — do menor para o maior score</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>#</th><th>Cliente</th><th>Health Score</th><th>Classificação</th><th>Financeiro</th><th>SACs</th><th>Visita</th><th>Contato</th><th>Plano de Ação</th></tr></thead>
            <tbody>
              ${scored.map((s, i) => `
                <tr data-goto="${s.cliente.cadastro.id}">
                  <td class="cell-muted">${i+1}</td>
                  <td class="cell-name">${Utils.escapeHtml(s.cliente.cadastro.nome)}</td>
                  <td>${Clientes.healthCellHtml(s.score)}</td>
                  <td><span class="badge" style="background:${Utils.healthColor(s.score)}18;color:${Utils.healthColor(s.score)}">${Health.classificar(s.score)}</span></td>
                  <td class="text-sm">${Math.round(s.componentes.financeiro)}</td>
                  <td class="text-sm">${Math.round(s.componentes.sacs)}</td>
                  <td class="text-sm">${Math.round(s.componentes.visita)}</td>
                  <td class="text-sm">${Math.round(s.componentes.contato)}</td>
                  <td class="text-sm">${Math.round(s.componentes.planoAcao)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    Utils.qsa('tr[data-goto]', root).forEach(tr => tr.addEventListener('click', () => App.goToCliente(tr.dataset.goto, 'indicadores')));
    Utils.qs('#btn-ver-pesos').addEventListener('click', () => App.navigate('configuracoes'));
  }

  return { render };
})();
