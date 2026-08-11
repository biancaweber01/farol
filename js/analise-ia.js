/* ==========================================================================
   analise-ia.js — "Analisar Cliente" (motor de insights por regras)
   ========================================================================== */

const AnaliseIA = (() => {

  function abrirModal(cliente) {
    const analise = Insights.analisarCliente(cliente);
    Modal.open({
      title: `✨ Análise — ${cliente.cadastro.nome}`,
      wide: true,
      hideFooter: true,
      body: `
        <div class="flex items-center gap-3 mb-3">
          <div class="avatar" style="background:${Utils.healthColor(analise.score)}">${analise.score}</div>
          <div>
            <div class="font-semibold">${analise.classificacao}</div>
            <div class="text-xs text-muted">Risco de churn: ${Utils.escapeHtml(analise.riscoChurn)} · Tendência: ${analise.tendencia === 'melhorou' ? '📈 Melhorou' : analise.tendencia === 'piorou' ? '📉 Piorou' : '➡️ Estável'}</div>
          </div>
        </div>

        <div class="card mb-3">
          <div class="card-title mb-2">Resumo Executivo</div>
          <div class="text-sm" style="line-height:1.6">${Utils.escapeHtml(analise.resumo)}</div>
        </div>

        <div class="grid-2 mb-3">
          <div class="card">
            <div class="card-title mb-2" style="color:var(--verde)">✓ Pontos positivos</div>
            <ul style="margin:0;padding-left:18px;">${analise.pontosPositivos.map(p => `<li class="text-sm mb-1">${Utils.escapeHtml(p)}</li>`).join('')}</ul>
          </div>
          <div class="card">
            <div class="card-title mb-2" style="color:var(--vermelho)">⚠ Pontos críticos</div>
            <ul style="margin:0;padding-left:18px;">${analise.pontosCriticos.map(p => `<li class="text-sm mb-1">${Utils.escapeHtml(p)}</li>`).join('')}</ul>
          </div>
        </div>

        <div class="card mb-3">
          <div class="card-title mb-2">🎯 Próximas ações sugeridas</div>
          <ul style="margin:0;padding-left:18px;">${analise.acoesSugeridas.map(a => `<li class="text-sm mb-1">${Utils.escapeHtml(a)}</li>`).join('')}</ul>
        </div>

        <div class="card mb-3">
          <div class="flex justify-between items-center mb-2">
            <div class="card-title">✉️ E-mail sugerido</div>
            <button class="btn btn-secondary btn-sm" id="btn-copiar-email"><i class="fa-solid fa-copy"></i> Copiar</button>
          </div>
          <pre style="white-space:pre-wrap;font-family:inherit;font-size:13px;background:var(--bg-subtle);padding:12px;border-radius:8px;margin:0;">${Utils.escapeHtml(analise.emailSugerido)}</pre>
        </div>

        <div class="card">
          <div class="flex justify-between items-center mb-2">
            <div class="card-title">📋 Plano de ação sugerido</div>
            <button class="btn btn-primary btn-sm" id="btn-criar-plano-sugerido"><i class="fa-solid fa-plus"></i> Criar plano com estas ações</button>
          </div>
          ${analise.planoSugerido.map(a => `<div class="text-sm mb-1">• ${Utils.escapeHtml(a.titulo)} <span class="text-xs text-muted">(prazo sugerido: ${a.prazo} dias)</span></div>`).join('')}
        </div>
      `,
    });

    Utils.qs('#btn-copiar-email')?.addEventListener('click', () => {
      navigator.clipboard.writeText(analise.emailSugerido).then(() => Utils.toast('E-mail copiado para a área de transferência', 'success'));
    });
    Utils.qs('#btn-criar-plano-sugerido')?.addEventListener('click', () => {
      const titulo = 'Plano de ação — recomendações automáticas';
      const descricao = analise.planoSugerido.map(a => `• ${a.titulo}`).join('\n');
      const prazoDias = Math.min(...analise.planoSugerido.map(a => a.prazo));
      Storage.addPlano(cliente.cadastro.id, {
        titulo, descricao,
        prazo: Utils.formatDateISO(Utils.addDays(new Date(), prazoDias)),
        prioridade: analise.classificacao === 'Crítico' ? 'Alta' : 'Média',
        status: 'Não iniciado', percentualConcluido: 0,
      });
      Utils.toast('Plano de ação criado a partir da análise', 'success');
      Modal.close();
      if (document.querySelector('#tab-content')) App.renderRoute('cliente', { id: cliente.cadastro.id, tab: 'planos' });
    });
  }

  return { abrirModal };
})();
