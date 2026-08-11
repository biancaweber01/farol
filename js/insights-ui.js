/* ==========================================================================
   insights-ui.js — Tela de Insights automáticos da carteira
   ========================================================================== */

const InsightsUI = (() => {

  function todosInsights() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    const doMotorExistente = Insights.gerarInsightsCarteira();
    const doRisco = InsightRiscoService.gerarInsightsCarteira(clientes);
    return doMotorExistente.concat(doRisco);
  }

  function render(root) {
    const all = todosInsights();
    const alta = all.filter(i => i.severidade === 'alta');
    const media = all.filter(i => i.severidade === 'media');
    const positiva = all.filter(i => i.severidade === 'positiva');

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Insights</h1><div class="page-subtitle">Alertas automáticos gerados a partir do histórico, SACs, visitas, planos de ação e sinais de risco</div></div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Alta severidade</div><div class="kpi-value" style="color:var(--vermelho)">${alta.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Média severidade</div><div class="kpi-value" style="color:var(--amarelo)">${media.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Destaques positivos</div><div class="kpi-value" style="color:var(--verde)">${positiva.length}</div></div>
      </div>

      <div class="tabs" id="insights-tabs">
        <button class="tab-btn active" data-f="todos">Todos (${all.length})</button>
        <button class="tab-btn" data-f="alta">Alta (${alta.length})</button>
        <button class="tab-btn" data-f="media">Média (${media.length})</button>
        <button class="tab-btn" data-f="positiva">Positivos (${positiva.length})</button>
        <button class="tab-btn" data-f="risco">Sinais de Risco</button>
      </div>
      <div id="insights-list"></div>
    `;

    function draw(filtro) {
      Utils.qsa('.tab-btn', root).forEach(b => b.classList.toggle('active', b.dataset.f === filtro));
      const list = filtro === 'todos' ? all : filtro === 'risco' ? all.filter(i => i.origem === 'risco') : all.filter(i => i.severidade === filtro);
      const el = Utils.qs('#insights-list');
      if (!list.length) { el.innerHTML = `<div class="empty-state"><i class="fa-solid fa-circle-check"></i><h4>Nenhum insight nessa categoria</h4></div>`; return; }
      el.innerHTML = list.map(i => `
        <div class="card mb-3 severity-${i.severidade}" style="cursor:pointer" data-goto="${i.clienteId}">
          <div class="flex items-start gap-3">
            <i class="fa-solid ${i.severidade==='alta'?'fa-triangle-exclamation':i.severidade==='positiva'?'fa-circle-check':'fa-circle-info'}" style="margin-top:2px;font-size:15px;color:${i.severidade==='alta'?'var(--vermelho)':i.severidade==='positiva'?'var(--verde)':'var(--amarelo)'}"></i>
            <div style="flex:1">
              <div class="font-semibold text-sm">${Utils.escapeHtml(i.texto)}</div>
              ${i.detalhe ? `<div class="text-sm text-muted mt-1">${Utils.escapeHtml(i.detalhe)}</div>` : ''}
              ${i.origem === 'risco' ? `<span class="badge badge-outline mt-1" style="margin-top:4px;">Sinal de Risco</span>` : ''}
            </div>
            <i class="fa-solid fa-angle-right text-faint" style="margin-top:2px;"></i>
          </div>
        </div>
      `).join('');
      Utils.qsa('[data-goto]', el).forEach(card => card.addEventListener('click', () => App.goToCliente(card.dataset.goto)));
    }
    Utils.qsa('.tab-btn', root).forEach(b => b.addEventListener('click', () => draw(b.dataset.f)));
    draw('todos');
  }

  return { render };
})();
