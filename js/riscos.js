/* ==========================================================================
   riscos.js — Gestão de Sinais de Risco (tela)
   ==========================================================================
   Consome exclusivamente RiscoService para dados/regras — este módulo só
   renderiza e liga eventos de UI, seguindo o mesmo padrão de sacs.js.
   ========================================================================== */

const Riscos = (() => {

  function todosSinaisAtivos() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    return RiscoService.listarTodosAtivos(clientes);
  }

  function todosSinais() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    let out = [];
    clientes.forEach(c => RiscoService.listarPorCliente(c).forEach(s => out.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome }, s))));
    return out;
  }

  function renderLista(root) {
    const sinais = todosSinais();
    const ativos = sinais.filter(s => RiscoService.estaAtivo(s));
    const criticos = ativos.filter(s => s.gravidade === 'Crítica');

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Sinais de Risco</h1><div class="page-subtitle">${ativos.length} sinais ativos de ${sinais.length} totais na carteira</div></div>
        <div class="page-header-actions"><button class="btn btn-primary" id="btn-novo-risco-global"><i class="fa-solid fa-plus"></i> Novo sinal</button></div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Sinais críticos</div><div class="kpi-value" style="color:var(--critico)">${criticos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Sinais ativos</div><div class="kpi-value" style="color:var(--vermelho)">${ativos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Em acompanhamento</div><div class="kpi-value">${sinais.filter(s=>s.status==='Em acompanhamento').length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Resolvidos</div><div class="kpi-value" style="color:var(--verde)">${sinais.filter(s=>s.status==='Resolvido').length}</div></div>
      </div>

      ${sinais.length ? `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Cliente</th><th>Categoria</th><th>Tipo</th><th>Gravidade</th><th>Status</th><th>Data</th><th>Responsável</th></tr></thead>
          <tbody>
            ${sinais.sort((a,b)=>new Date(b.criadoEm)-new Date(a.criadoEm)).map(s => sinalRowHtml(s)).join('')}
          </tbody>
        </table>
      </div>
      ` : `
      <div class="card"><div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><h4>Nenhum sinal de risco registrado</h4><p>Registre o primeiro sinal percebido na sua carteira.</p></div></div>
      `}
    `;
    Utils.qsa('tr[data-goto]', root).forEach(tr => tr.addEventListener('click', () => App.goToCliente(tr.dataset.goto, 'riscos', tr.dataset.item)));
    Utils.qs('#btn-novo-risco-global').addEventListener('click', abrirSeletorClienteParaRisco);
  }

  function sinalRowHtml(s) {
    return `<tr data-goto="${s.clienteId}" data-item="${s.id}">
      <td class="cell-name">${Utils.escapeHtml(s.clienteNome)}</td>
      <td><span class="badge badge-outline">${Utils.escapeHtml(s.categoria)}</span></td>
      <td class="text-sm truncate-1" style="max-width:220px">${Utils.escapeHtml(s.tipo || s.descricao || '—')}</td>
      <td>${gravidadeBadge(s.gravidade)}</td>
      <td>${statusRiscoBadge(s.status)}</td>
      <td>${Utils.formatDate(s.dataOcorrencia)}</td>
      <td class="text-sm">${Utils.escapeHtml(s.responsavel || '—')}</td>
    </tr>`;
  }

  function gravidadeBadge(g) {
    const map = { 'Crítica': { bg: '#450A0A', text: '#FCA5A5' }, 'Alta': { bg: '#FFEDD5', text: '#9A3412' }, 'Média': { bg: '#FEF9C3', text: '#854D0E' }, 'Baixa': { bg: '#F1F5F9', text: '#475569' } };
    const c = map[g] || map['Baixa'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}">${Utils.escapeHtml(g||'—')}</span>`;
  }

  function statusRiscoBadge(s) {
    const map = {
      'Identificado': { bg: '#FEF9C3', text: '#854D0E' },
      'Em acompanhamento': { bg: '#DBEAFE', text: '#1E40AF' },
      'Resolvido': { bg: '#DCFCE7', text: '#166534' },
      'Encerrado sem ação': { bg: '#F1F5F9', text: '#475569' },
    };
    const c = map[s] || map['Identificado'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}">${Utils.escapeHtml(s||'—')}</span>`;
  }

  function abrirSeletorClienteParaRisco() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo).sort((a,b)=>a.cadastro.nome.localeCompare(b.cadastro.nome));
    Modal.open({
      title: 'Selecione o cliente',
      body: `<select class="form-select" id="sel-cliente-risco">${clientes.map(c=>`<option value="${c.cadastro.id}">${Utils.escapeHtml(c.cadastro.nome)}</option>`).join('')}</select>`,
      confirmLabel: 'Continuar',
      onConfirm: () => { abrirModalRisco(Storage.getClienteById(Utils.qs('#sel-cliente-risco').value)); return true; }
    });
  }

  /* ---------- Aba do cliente ---------- */

  function renderCliente(container, cliente, itemId) {
    const sinais = [...RiscoService.listarPorCliente(cliente)].sort((a,b)=>new Date(b.criadoEm)-new Date(a.criadoEm));
    const ativos = sinais.filter(s => RiscoService.estaAtivo(s));
    const criticos = ativos.filter(s => s.gravidade === 'Crítica');

    container.innerHTML = `
      <div class="grid-3 mb-4">
        <div class="kpi-card"><div class="kpi-label">Sinais ativos</div><div class="kpi-value" style="color:var(--vermelho);font-size:20px">${ativos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Críticos</div><div class="kpi-value" style="color:var(--critico);font-size:20px">${criticos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Resolvidos</div><div class="kpi-value" style="color:var(--verde);font-size:20px">${sinais.filter(s=>s.status==='Resolvido').length}</div></div>
      </div>
      <div class="flex justify-between items-center mb-3">
        <div class="text-sm text-muted">${sinais.length} sinal(is) registrado(s)</div>
        <button class="btn btn-primary btn-sm" id="btn-novo-risco"><i class="fa-solid fa-plus"></i> Novo sinal de risco</button>
      </div>
      ${sinais.length ? sinais.map(s => sinalCardHtml(s, cliente)).join('') : `<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><h4>Nenhum sinal de risco</h4><p>Registre um fato percebido durante o relacionamento com este cliente.</p></div>`}
    `;
    Utils.qs('#btn-novo-risco').addEventListener('click', () => abrirModalRisco(cliente));
    Utils.qsa('[data-edit-risco]', container).forEach(btn => btn.addEventListener('click', () => {
      const s = RiscoService.obterPorId(cliente, btn.dataset.editRisco);
      abrirModalRisco(cliente, s);
    }));
    Utils.qsa('[data-del-risco]', container).forEach(btn => btn.addEventListener('click', () => {
      Modal.confirmDialog('Remover este sinal de risco? O histórico de auditoria permanecerá registrado no cliente.', () => {
        RiscoService.remover(cliente.cadastro.id, btn.dataset.delRisco);
        renderCliente(container, Storage.getClienteById(cliente.cadastro.id));
      });
    }));
    Utils.qsa('[data-resolver-risco]', container).forEach(btn => btn.addEventListener('click', () => {
      abrirModalEncerrarRisco(cliente, btn.dataset.resolverRisco);
    }));
    // Navegação "clicar no sinal na lista global" — rola até o card e
    // destaca temporariamente, sem abrir modal (ver Utils.destacarElemento).
    if (itemId) Utils.destacarElemento(`risco-${itemId}`);
  }

  function sinalCardHtml(s, cliente) {
    const ativo = RiscoService.estaAtivo(s);
    const planoVinculado = s.planoAcaoId ? (cliente.planos || []).find(p => p.id === s.planoAcaoId) : null;
    return `<div class="card mb-3 ${ativo && s.gravidade === 'Crítica' ? 'severity-alta' : ''}" id="risco-${s.id}">
      <div class="flex justify-between items-start">
        <div>
          <div class="flex items-center gap-2" style="flex-wrap:wrap;">
            ${gravidadeBadge(s.gravidade)}
            <span class="badge badge-outline">${Utils.escapeHtml(s.categoria)}</span>
            ${statusRiscoBadge(s.status)}
          </div>
          <div class="text-sm font-semibold mt-1">${Utils.escapeHtml(s.tipo || 'Outro')}</div>
        </div>
        <div class="flex gap-1">
          <button class="icon-btn btn-sm" data-edit-risco="${s.id}" style="width:28px;height:28px;"><i class="fa-solid fa-pen text-xs"></i></button>
          <button class="icon-btn btn-sm" data-del-risco="${s.id}" style="width:28px;height:28px;"><i class="fa-solid fa-trash text-xs"></i></button>
        </div>
      </div>
      ${s.descricao ? `<div class="text-sm text-muted mt-2">${Utils.escapeHtml(s.descricao)}</div>` : ''}
      <div class="divider"></div>
      <div class="flex gap-4 text-xs text-muted" style="flex-wrap:wrap;">
        <span>Registrado por: <strong>${Utils.escapeHtml(s.registradoPor||'—')}</strong></span>
        <span>Ocorrência: <strong>${Utils.formatDate(s.dataOcorrencia)}</strong></span>
        <span>Responsável: <strong>${Utils.escapeHtml(s.responsavel||'—')}</strong></span>
        <span>Revisão prevista: <strong>${s.dataRevisao ? Utils.formatDate(s.dataRevisao) : '—'}</strong></span>
      </div>
      ${planoVinculado ? `<div class="text-xs text-muted mt-2"><i class="fa-solid fa-link"></i> Plano de ação vinculado: <strong>${Utils.escapeHtml(planoVinculado.titulo)}</strong></div>` : ''}
      ${s.observacoes ? `<div class="text-sm mt-2"><strong>Observações:</strong> ${Utils.escapeHtml(s.observacoes)}</div>` : ''}
      ${ativo ? `<div class="mt-3"><button class="btn btn-secondary btn-sm" data-resolver-risco="${s.id}"><i class="fa-solid fa-flag-checkered"></i> Encerrar sinal</button></div>` : ''}
    </div>`;
  }

  /* ---------- Modal de criação/edição ---------- */

  function abrirModalRisco(cliente, existente) {
    const isEdit = !!existente;
    const config = Storage.getConfig();
    const categoriaInicial = existente?.categoria || config.categoriasSinalRisco[0];
    const planosDisponiveis = (cliente.planos || []).filter(p => p.status !== 'Concluído');

    Modal.open({
      title: isEdit ? 'Editar Sinal de Risco' : 'Novo Sinal de Risco',
      wide: true,
      body: `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Categoria *</label>
            <select class="form-select" id="r-categoria">${config.categoriasSinalRisco.map(c => `<option value="${Utils.escapeHtml(c)}" ${c===categoriaInicial?'selected':''}>${Utils.escapeHtml(c)}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label class="form-label">Tipo <span id="r-tipo-obrigatorio">*</span></label>
            <select class="form-select" id="r-tipo"></select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Descrição <span id="r-descricao-obrigatoria" class="text-faint"></span></label>
          <textarea class="form-textarea" id="r-descricao" placeholder="Detalhe o que foi percebido...">${Utils.escapeHtml(existente?.descricao||'')}</textarea>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Gravidade *</label><select class="form-select" id="r-gravidade">${config.gravidadesSinalRisco.map(g => `<option value="${g}" ${g===(existente?.gravidade||'Média')?'selected':''}>${g}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Data da ocorrência *</label><input class="form-input" type="date" id="r-data-ocorrencia" value="${existente?.dataOcorrencia || Storage.todayISO()}"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Responsável pelo acompanhamento</label><input class="form-input" id="r-responsavel" value="${Utils.escapeHtml(existente?.responsavel || config.usuarioAtual)}"></div>
          <div class="form-group"><label class="form-label">Data prevista para revisão</label><input class="form-input" type="date" id="r-data-revisao" value="${existente?.dataRevisao||''}"></div>
        </div>
        ${planosDisponiveis.length ? `
        <div class="form-group">
          <label class="form-label">Plano de ação relacionado (opcional)</label>
          <select class="form-select" id="r-plano"><option value="">Nenhum</option>${planosDisponiveis.map(p => `<option value="${p.id}" ${p.id===existente?.planoAcaoId?'selected':''}>${Utils.escapeHtml(p.titulo)}</option>`).join('')}</select>
        </div>
        ` : `<input type="hidden" id="r-plano" value="">`}
        <div class="form-group"><label class="form-label">Observações</label><textarea class="form-textarea" id="r-observacoes" style="min-height:60px">${Utils.escapeHtml(existente?.observacoes||'')}</textarea></div>
      `,
      confirmLabel: isEdit ? 'Salvar alterações' : 'Registrar sinal',
      onConfirm: () => {
        const dados = {
          categoria: Utils.qs('#r-categoria').value,
          tipo: Utils.qs('#r-tipo').value || null,
          descricao: Utils.qs('#r-descricao').value.trim(),
          gravidade: Utils.qs('#r-gravidade').value,
          dataOcorrencia: Utils.qs('#r-data-ocorrencia').value,
          responsavel: Utils.qs('#r-responsavel').value.trim(),
          dataRevisao: Utils.qs('#r-data-revisao').value || null,
          planoAcaoId: Utils.qs('#r-plano').value || null,
          observacoes: Utils.qs('#r-observacoes').value.trim(),
        };

        if (isEdit) {
          const erros = RiscoService.validar(dados);
          if (erros.length) { Utils.toast(erros[0], 'warning'); return false; }
          RiscoService.atualizar(cliente.cadastro.id, existente.id, dados);
          Utils.toast('Sinal de risco atualizado', 'success');
        } else {
          const resultado = RiscoService.criar(cliente.cadastro.id, dados);
          if (!resultado.sucesso) { Utils.toast(resultado.erros[0], 'warning'); return false; }
          Utils.toast('Sinal de risco registrado', 'success');
        }
        if (document.querySelector('#tab-content')) {
          App.renderRoute('cliente', { id: cliente.cadastro.id, tab: 'riscos' });
        } else if (document.querySelector('#btn-novo-risco-global')) {
          App.renderRoute('riscos');
        }
        return true;
      }
    });

    // Popular e sincronizar o select de Tipo com a categoria escolhida —
    // "Outro" não tem tipos fixos (a descrição é obrigatória nesse caso).
    function atualizarTipos() {
      const categoria = Utils.qs('#r-categoria').value;
      const tipos = config.tiposSinalRiscoPorCategoria[categoria] || [];
      const selectTipo = Utils.qs('#r-tipo');
      const obrigatorioTipo = Utils.qs('#r-tipo-obrigatorio');
      const obrigatorioDescricao = Utils.qs('#r-descricao-obrigatoria');
      if (categoria === 'Outro') {
        selectTipo.innerHTML = '<option value="">—</option>';
        selectTipo.disabled = true;
        obrigatorioTipo.textContent = '';
        obrigatorioDescricao.textContent = '(obrigatória para "Outro")';
      } else {
        selectTipo.disabled = false;
        selectTipo.innerHTML = tipos.map(t => `<option value="${Utils.escapeHtml(t)}" ${t===existente?.tipo?'selected':''}>${Utils.escapeHtml(t)}</option>`).join('');
        obrigatorioTipo.textContent = '*';
        obrigatorioDescricao.textContent = '';
      }
    }
    Utils.qs('#r-categoria').addEventListener('change', atualizarTipos);
    atualizarTipos();
  }

  function abrirModalEncerrarRisco(cliente, sinalId) {
    const sinal = RiscoService.obterPorId(cliente, sinalId);
    if (!sinal) return;
    Modal.open({
      title: 'Encerrar Sinal de Risco',
      body: `
        <div class="text-sm text-muted mb-3">${Utils.escapeHtml(sinal.categoria)}${sinal.tipo ? ' — ' + Utils.escapeHtml(sinal.tipo) : ''}</div>
        <div class="form-group">
          <label class="form-label">Como este sinal foi encerrado?</label>
          <select class="form-select" id="rf-status">
            <option value="Resolvido">Resolvido</option>
            <option value="Encerrado sem ação">Encerrado sem ação</option>
          </select>
        </div>
        <div class="form-group"><label class="form-label">Observações finais</label><textarea class="form-textarea" id="rf-observacoes" placeholder="Como a situação foi tratada..."></textarea></div>
      `,
      confirmLabel: 'Encerrar',
      onConfirm: () => {
        const status = Utils.qs('#rf-status').value;
        const observacoes = Utils.qs('#rf-observacoes').value.trim();
        const resultado = RiscoService.encerrar(cliente.cadastro.id, sinalId, status, observacoes);
        if (!resultado.sucesso) { Utils.toast(resultado.erros[0], 'error'); return false; }
        Utils.toast('Sinal de risco encerrado', 'success');
        if (document.querySelector('#tab-content')) App.renderRoute('cliente', { id: cliente.cadastro.id, tab: 'riscos' });
        return true;
      }
    });
  }

  return { renderLista, renderCliente, abrirModalRisco, todosSinaisAtivos, todosSinais, gravidadeBadge, statusRiscoBadge };
})();
