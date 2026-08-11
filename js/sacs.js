/* ==========================================================================
   sacs.js — Gestão de SACs
   ========================================================================== */

const Sacs = (() => {

  function todosSacs() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    let out = [];
    clientes.forEach(c => (c.sacs || []).forEach(s => out.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome }, s))));
    return out;
  }

  function renderLista(root) {
    const sacs = todosSacs();
    const abertos = sacs.filter(s => s.status !== 'Encerrado' && s.status !== 'Resolvido');
    const criticos = abertos.filter(s => s.prioridade === 'Crítica');
    const vencidos = abertos.filter(s => s.dataPrevisao && Utils.daysBetween(s.dataPrevisao) > 0);
    const acima30 = abertos.filter(s => Utils.daysBetween(s.dataAbertura) > 30);

    root.innerHTML = `
      <div class="page-header">
        <div><h1>SACs</h1><div class="page-subtitle">${abertos.length} SACs abertos de ${sacs.length} totais na carteira</div></div>
        <div class="page-header-actions"><button class="btn btn-primary" id="btn-novo-sac-global"><i class="fa-solid fa-plus"></i> Novo SAC</button></div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">SACs críticos</div><div class="kpi-value" style="color:var(--vermelho)">${criticos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">SACs vencidos</div><div class="kpi-value" style="color:var(--amarelo)">${vencidos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Acima de 30 dias</div><div class="kpi-value">${acima30.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total abertos</div><div class="kpi-value">${abertos.length}</div></div>
      </div>

      ${sacs.length ? `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Número</th><th>Cliente</th><th>Título</th><th>Prioridade</th><th>Status</th><th>Dias em aberto</th><th>Previsão</th></tr></thead>
          <tbody>
            ${sacs.sort((a,b)=>new Date(b.criadoEm)-new Date(a.criadoEm)).map(s => sacRowHtml(s)).join('')}
          </tbody>
        </table>
      </div>
      ` : `
      <div class="card"><div class="empty-state"><i class="fa-solid fa-headset"></i><h4>Nenhum SAC registrado</h4><p>Abra o primeiro SAC da sua carteira.</p></div></div>
      `}
    `;
    Utils.qsa('tr[data-goto]', root).forEach(tr => tr.addEventListener('click', () => App.goToCliente(tr.dataset.goto, 'sacs', tr.dataset.item)));
    Utils.qs('#btn-novo-sac-global').addEventListener('click', abrirSeletorClienteParaSac);
  }

  function sacRowHtml(s) {
    const dias = Utils.daysBetween(s.dataAbertura);
    const vencido = s.dataPrevisao && Utils.daysBetween(s.dataPrevisao) > 0 && s.status !== 'Encerrado' && s.status !== 'Resolvido';
    return `<tr data-goto="${s.clienteId}" data-item="${s.id}">
      <td class="font-semibold">${Utils.escapeHtml(s.numero)}</td>
      <td>${Utils.escapeHtml(s.clienteNome)}</td>
      <td class="text-sm truncate-1" style="max-width:220px">${Utils.escapeHtml(s.titulo)}</td>
      <td>${prioridadeBadge(s.prioridade)}</td>
      <td>${statusSacBadge(s.status)}</td>
      <td>${dias !== null ? dias + ' dias' : '—'}</td>
      <td style="color:${vencido?'var(--vermelho)':'inherit'}">${s.dataPrevisao ? Utils.formatDate(s.dataPrevisao) : '—'} ${vencido ? '<i class="fa-solid fa-triangle-exclamation" title="Vencido"></i>' : ''}</td>
    </tr>`;
  }

  function prioridadeBadge(p) {
    const map = { 'Crítica': { bg: '#FEE2E2', text: '#991B1B' }, 'Alta': { bg: '#FFEDD5', text: '#9A3412' }, 'Média': { bg: '#FEF9C3', text: '#854D0E' }, 'Baixa': { bg: '#F1F5F9', text: '#475569' } };
    const c = map[p] || map['Baixa'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}">${Utils.escapeHtml(p||'—')}</span>`;
  }

  function statusSacBadge(s) {
    const map = { 'Aberto': { bg:'#FEF9C3', text:'#854D0E' }, 'Em andamento': { bg:'#DBEAFE', text:'#1E40AF' }, 'Aguardando cliente': { bg:'#F1F5F9', text:'#475569' }, 'Resolvido': { bg:'#DCFCE7', text:'#166534' }, 'Encerrado': { bg:'#DCFCE7', text:'#166534' } };
    const c = map[s] || map['Aberto'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}">${Utils.escapeHtml(s||'—')}</span>`;
  }

  function abrirSeletorClienteParaSac() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo).sort((a,b)=>a.cadastro.nome.localeCompare(b.cadastro.nome));
    Modal.open({
      title: 'Selecione o cliente',
      body: `<select class="form-select" id="sel-cliente-sac">${clientes.map(c=>`<option value="${c.cadastro.id}">${Utils.escapeHtml(c.cadastro.nome)}</option>`).join('')}</select>`,
      confirmLabel: 'Continuar',
      onConfirm: () => { abrirModalSac(Storage.getClienteById(Utils.qs('#sel-cliente-sac').value)); return true; }
    });
  }

  function renderCliente(container, cliente, itemId) {
    const sacs = [...(cliente.sacs || [])].sort((a,b)=>new Date(b.criadoEm)-new Date(a.criadoEm));
    const criticos = sacs.filter(s => s.prioridade === 'Crítica' && s.status !== 'Encerrado' && s.status !== 'Resolvido').length;
    const vencidos = sacs.filter(s => s.dataPrevisao && Utils.daysBetween(s.dataPrevisao) > 0 && s.status !== 'Encerrado' && s.status !== 'Resolvido').length;
    const acima30 = sacs.filter(s => Utils.daysBetween(s.dataAbertura) > 30 && s.status !== 'Encerrado' && s.status !== 'Resolvido').length;

    container.innerHTML = `
      <div class="grid-3 mb-4">
        <div class="kpi-card"><div class="kpi-label">Críticos</div><div class="kpi-value" style="color:var(--vermelho);font-size:20px">${criticos}</div></div>
        <div class="kpi-card"><div class="kpi-label">Vencidos</div><div class="kpi-value" style="color:var(--amarelo);font-size:20px">${vencidos}</div></div>
        <div class="kpi-card"><div class="kpi-label">Acima de 30 dias</div><div class="kpi-value" style="font-size:20px">${acima30}</div></div>
      </div>
      <div class="flex justify-between items-center mb-3">
        <div class="text-sm text-muted">${sacs.length} SAC(s) registrado(s)</div>
        <button class="btn btn-primary btn-sm" id="btn-novo-sac"><i class="fa-solid fa-plus"></i> Novo SAC</button>
      </div>
      ${sacs.length ? sacs.map(s => sacCardHtml(s)).join('') : `<div class="empty-state"><i class="fa-solid fa-headset"></i><h4>Nenhum SAC</h4><p>Este cliente não possui SACs registrados.</p></div>`}
    `;
    Utils.qs('#btn-novo-sac').addEventListener('click', () => abrirModalSac(cliente));
    Utils.qsa('[data-edit-sac]', container).forEach(btn => btn.addEventListener('click', () => {
      const s = cliente.sacs.find(x => x.id === btn.dataset.editSac);
      abrirModalSac(cliente, s);
    }));
    Utils.qsa('[data-del-sac]', container).forEach(btn => btn.addEventListener('click', () => {
      Modal.confirmDialog('Remover este SAC?', () => {
        Storage.deleteSac(cliente.cadastro.id, btn.dataset.delSac);
        renderCliente(container, Storage.getClienteById(cliente.cadastro.id));
      });
    }));
    // Navegação "clicar no SAC na lista global" — rola até o card e
    // destaca temporariamente, sem abrir modal (ver Utils.destacarElemento).
    if (itemId) Utils.destacarElemento(`sac-${itemId}`);
  }

  function sacCardHtml(s) {
    const dias = Utils.daysBetween(s.dataAbertura);
    return `<div class="card mb-3" id="sac-${s.id}">
      <div class="flex justify-between items-start">
        <div>
          <div class="flex items-center gap-2">
            <span class="font-semibold">${Utils.escapeHtml(s.numero)}</span>
            ${prioridadeBadge(s.prioridade)}
            ${statusSacBadge(s.status)}
          </div>
          <div class="text-sm font-semibold mt-1">${Utils.escapeHtml(s.titulo)}</div>
        </div>
        <div class="flex gap-1">
          <button class="icon-btn btn-sm" data-edit-sac="${s.id}" style="width:28px;height:28px;"><i class="fa-solid fa-pen text-xs"></i></button>
          <button class="icon-btn btn-sm" data-del-sac="${s.id}" style="width:28px;height:28px;"><i class="fa-solid fa-trash text-xs"></i></button>
        </div>
      </div>
      ${s.descricao ? `<div class="text-sm text-muted mt-2">${Utils.escapeHtml(s.descricao)}</div>` : ''}
      <div class="divider"></div>
      <div class="flex gap-4 text-xs text-muted" style="flex-wrap:wrap;">
        <span>Responsável: <strong>${Utils.escapeHtml(s.responsavel||'—')}</strong></span>
        <span>Aberto em: <strong>${Utils.formatDate(s.dataAbertura)}</strong></span>
        <span>Dias em aberto: <strong>${dias ?? '—'}</strong></span>
        <span>Previsão: <strong>${s.dataPrevisao ? Utils.formatDate(s.dataPrevisao) : '—'}</strong></span>
        <span>Impacto: <strong>${Utils.escapeHtml(s.impacto||'—')}</strong></span>
      </div>
    </div>`;
  }

  function abrirModalSac(cliente, existente) {
    const isEdit = !!existente;
    Modal.open({
      title: isEdit ? 'Editar SAC' : 'Novo SAC',
      wide: true,
      body: `
        <div class="form-group"><label class="form-label">Título *</label><input class="form-input" id="s-titulo" value="${Utils.escapeHtml(existente?.titulo||'')}" placeholder="Ex: Erro no faturamento de plugins"></div>
        <div class="form-group"><label class="form-label">Descrição</label><textarea class="form-textarea" id="s-descricao">${Utils.escapeHtml(existente?.descricao||'')}</textarea></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Prioridade</label><select class="form-select" id="s-prioridade"><option ${existente?.prioridade==='Crítica'?'selected':''}>Crítica</option><option ${existente?.prioridade==='Alta'?'selected':''}>Alta</option><option ${existente?.prioridade==='Média'||!existente?'selected':''}>Média</option><option ${existente?.prioridade==='Baixa'?'selected':''}>Baixa</option></select></div>
          <div class="form-group"><label class="form-label">Status</label><select class="form-select" id="s-status"><option ${existente?.status==='Aberto'||!existente?'selected':''}>Aberto</option><option ${existente?.status==='Em andamento'?'selected':''}>Em andamento</option><option ${existente?.status==='Aguardando cliente'?'selected':''}>Aguardando cliente</option><option ${existente?.status==='Resolvido'?'selected':''}>Resolvido</option><option ${existente?.status==='Encerrado'?'selected':''}>Encerrado</option></select></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Data de abertura</label><input class="form-input" type="date" id="s-abertura" value="${existente?.dataAbertura || Storage.todayISO()}"></div>
          <div class="form-group"><label class="form-label">Data de previsão</label><input class="form-input" type="date" id="s-previsao" value="${existente?.dataPrevisao||''}"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Responsável</label><input class="form-input" id="s-responsavel" value="${Utils.escapeHtml(existente?.responsavel||'')}"></div>
          <div class="form-group"><label class="form-label">Impacto</label><select class="form-select" id="s-impacto"><option ${existente?.impacto==='Alto'?'selected':''}>Alto</option><option ${existente?.impacto==='Médio'||!existente?'selected':''}>Médio</option><option ${existente?.impacto==='Baixo'?'selected':''}>Baixo</option></select></div>
        </div>
      `,
      confirmLabel: isEdit ? 'Salvar alterações' : 'Abrir SAC',
      onConfirm: () => {
        const titulo = Utils.qs('#s-titulo').value.trim();
        if (!titulo) { Utils.toast('Informe o título do SAC', 'warning'); return false; }
        const payload = {
          titulo, descricao: Utils.qs('#s-descricao').value.trim(), prioridade: Utils.qs('#s-prioridade').value,
          status: Utils.qs('#s-status').value, dataAbertura: Utils.qs('#s-abertura').value, dataPrevisao: Utils.qs('#s-previsao').value,
          responsavel: Utils.qs('#s-responsavel').value.trim(), impacto: Utils.qs('#s-impacto').value,
        };
        if (isEdit) Storage.updateSac(cliente.cadastro.id, existente.id, payload);
        else Storage.addSac(cliente.cadastro.id, payload);
        Utils.toast(isEdit ? 'SAC atualizado' : 'SAC aberto com sucesso', 'success');
        // Re-renderiza a tela certa (página do cliente ou lista global de SACs) —
        // ver explicação equivalente em visitas.js.
        if (document.querySelector('#tab-content')) {
          App.renderRoute('cliente', { id: cliente.cadastro.id, tab: 'sacs' });
        } else if (document.querySelector('#btn-novo-sac-global')) {
          App.renderRoute('sacs');
        }
        return true;
      }
    });
  }

  return { renderLista, renderCliente, abrirModalSac, todosSacs };
})();
