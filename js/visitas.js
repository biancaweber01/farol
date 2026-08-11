/* ==========================================================================
   visitas.js — Registro e listagem de Visitas
   ========================================================================== */

const Visitas = (() => {

  /* ---------- Estado de filtro da lista global (variável de módulo,
     nunca localStorage — mesmo motivo documentado em planos.js). ---------- */
  let stateLista = FiltroLista.criarEstado(['tipo', 'responsavelClienteCS']);

  function todasVisitas() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    let out = [];
    clientes.forEach(c => (c.visitas || []).forEach(v => out.push(Object.assign({
      clienteId: c.cadastro.id,
      clienteNome: c.cadastro.nome,
      responsavelClienteCS: c.cadastro.responsavelCS, // indireto: não existe responsável na própria visita, ver diagnóstico
    }, v))));
    return out;
  }

  function renderLista(root) {
    const todas = todasVisitas();

    const filtradas = FiltroLista.aplicar(todas, stateLista, {
      buscaEm: ['clienteNome', 'participantes', 'objetivo'],
      campoData: 'data',
    });
    filtradas.sort((a, b) => new Date(b.data) - new Date(a.data));

    const tipos = Utils.uniq(todas.map(v => v.tipo).filter(Boolean));
    const responsaveis = Utils.uniq(todas.map(v => v.responsavelClienteCS).filter(Boolean));

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Visitas</h1><div class="page-subtitle">${todas.length} visitas registradas na carteira</div></div>
        <div class="page-header-actions"><button class="btn btn-primary" id="btn-nova-visita-global"><i class="fa-solid fa-plus"></i> Nova visita</button></div>
      </div>

      ${FiltroLista.cabecalhoHtml(stateLista, 'Buscar por cliente, participantes ou objetivo...')}

      <div class="text-xs text-muted mb-2">${filtradas.length} de ${todas.length} visita(s)</div>

      ${filtradas.length ? `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Data</th><th>Cliente</th><th>Tipo</th><th>Participantes</th><th>Objetivo</th><th></th></tr></thead>
          <tbody>
            ${filtradas.map(v => `
              <tr data-goto="${v.clienteId}" data-item="${v.id}">
                <td>${Utils.formatDate(v.data)}</td>
                <td class="cell-name">${Utils.escapeHtml(v.clienteNome)}</td>
                <td><span class="badge badge-outline">${Utils.escapeHtml(v.tipo||'—')}</span></td>
                <td class="text-sm">${Utils.escapeHtml(v.participantes||'—')}</td>
                <td class="text-sm truncate-1" style="max-width:260px;">${Utils.escapeHtml(v.objetivo||'—')}</td>
                <td><i class="fa-solid fa-angle-right text-muted"></i></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ` : `
      <div class="card"><div class="empty-state"><i class="fa-solid fa-person-walking-arrow-right"></i><h4>Nenhuma visita encontrada</h4><p>Ajuste os filtros ou registre uma nova visita.</p></div></div>
      `}
    `;
    Utils.qsa('tr[data-goto]', root).forEach(tr => tr.addEventListener('click', () => App.goToCliente(tr.dataset.goto, 'visitas', tr.dataset.item)));
    Utils.qs('#btn-nova-visita-global').addEventListener('click', () => abrirSeletorClienteParaVisita());

    Utils.qs('[data-fl-busca]', root).addEventListener('input', (e) => {
      const selecaoAntes = FiltroLista.capturarSelecaoBusca(root);
      stateLista.busca = e.target.value;
      renderLista(root);
      FiltroLista.restaurarFocoBusca(root, selecaoAntes);
    });
    Utils.qs('[data-fl-abrir]', root).addEventListener('click', (e) => {
      FiltroLista.abrirPopover(e.currentTarget, stateLista, [
        { label: 'Tipo de visita', chave: 'tipo', valores: tipos },
        { label: 'Responsável do cliente', chave: 'responsavelClienteCS', valores: responsaveis },
      ], { mostrarPeriodo: true }, () => renderLista(root));
    });
    const btnLimpar = Utils.qs('[data-fl-limpar]', root);
    if (btnLimpar) btnLimpar.addEventListener('click', () => { FiltroLista.limpar(stateLista); renderLista(root); });
  }

  function abrirSeletorClienteParaVisita() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo).sort((a,b)=>a.cadastro.nome.localeCompare(b.cadastro.nome));
    Modal.open({
      title: 'Selecione o cliente',
      body: `<select class="form-select" id="sel-cliente-visita">${clientes.map(c=>`<option value="${c.cadastro.id}">${Utils.escapeHtml(c.cadastro.nome)}</option>`).join('')}</select>`,
      confirmLabel: 'Continuar',
      onConfirm: () => {
        const id = Utils.qs('#sel-cliente-visita').value;
        abrirModalVisita(Storage.getClienteById(id));
        return true;
      }
    });
  }

  function renderCliente(container, cliente, itemId) {
    const visitas = [...(cliente.visitas || [])].sort((a,b)=>new Date(b.data)-new Date(a.data));
    container.innerHTML = `
      <div class="flex justify-between items-center mb-3">
        <div class="text-sm text-muted">${visitas.length} visita(s) registrada(s)</div>
        <button class="btn btn-primary btn-sm" id="btn-nova-visita"><i class="fa-solid fa-plus"></i> Registrar visita</button>
      </div>
      <div id="lista-visitas-cliente">${visitas.length ? visitas.map(v => visitaCardHtml(v, cliente)).join('') : `<div class="empty-state"><i class="fa-solid fa-person-walking-arrow-right"></i><h4>Nenhuma visita</h4><p>Registre a primeira visita deste cliente.</p></div>`}</div>
    `;
    Utils.qs('#btn-nova-visita').addEventListener('click', () => abrirModalVisita(cliente));
    Utils.qsa('[data-del-visita]', container).forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      Modal.confirmDialog('Remover esta visita?', () => {
        Storage.deleteVisita(cliente.cadastro.id, btn.dataset.delVisita);
        renderCliente(container, Storage.getClienteById(cliente.cadastro.id));
      });
    }));
    Utils.qsa('[data-edit-visita]', container).forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const v = cliente.visitas.find(x => x.id === btn.dataset.editVisita);
      abrirModalVisita(cliente, v);
    }));
    // Navegação "clicar na visita na lista global" — rola até o card e
    // destaca temporariamente, sem abrir modal (ver Utils.destacarElemento).
    if (itemId) Utils.destacarElemento(`visita-${itemId}`);
  }

  function visitaCardHtml(v) {
    return `
      <div class="card mb-3" id="visita-${v.id}">
        <div class="flex justify-between items-start">
          <div>
            <div class="flex items-center gap-2">
              <span class="font-semibold">${Utils.formatDate(v.data)}</span>
              <span class="badge badge-outline">${Utils.escapeHtml(v.tipo || '—')}</span>
              <span class="badge badge-outline">${Utils.escapeHtml(v.modalidade || '—')}</span>
            </div>
            <div class="text-xs text-muted mt-1">Participantes: ${Utils.escapeHtml(v.participantes || '—')}</div>
          </div>
          <div class="flex gap-1">
            <button class="icon-btn btn-sm" data-edit-visita="${v.id}" style="width:28px;height:28px;"><i class="fa-solid fa-pen text-xs"></i></button>
            <button class="icon-btn btn-sm" data-del-visita="${v.id}" style="width:28px;height:28px;"><i class="fa-solid fa-trash text-xs"></i></button>
          </div>
        </div>
        <div class="divider"></div>
        ${v.objetivo ? `<div class="text-sm mb-2"><strong>Objetivo:</strong> ${Utils.escapeHtml(v.objetivo)}</div>` : ''}
        ${v.resumo ? `<div class="text-sm mb-2"><strong>Resumo / Ata:</strong> ${Utils.escapeHtml(v.resumo)}</div>` : ''}
        ${v.pendencias ? `<div class="text-sm mb-2"><strong>Pendências:</strong> ${Utils.escapeHtml(v.pendencias)}</div>` : ''}
        ${v.proximosPassos ? `<div class="text-sm"><strong>Próximos passos:</strong> ${Utils.escapeHtml(v.proximosPassos)}</div>` : ''}
      </div>
    `;
  }

  function abrirModalVisita(cliente, existente) {
    const isEdit = !!existente;
    Modal.open({
      title: isEdit ? 'Editar Visita' : 'Registrar Visita',
      wide: true,
      body: `
        <div class="form-row">
          <div class="form-group"><label class="form-label">Data *</label><input class="form-input" type="date" id="v-data" value="${existente?.data || Storage.todayISO()}"></div>
          <div class="form-group"><label class="form-label">Tipo</label><select class="form-select" id="v-tipo"><option ${existente?.tipo==='Visita de relacionamento'?'selected':''}>Visita de relacionamento</option><option ${existente?.tipo==='Reunião de acompanhamento'?'selected':''}>Reunião de acompanhamento</option><option ${existente?.tipo==='Renovação'?'selected':''}>Renovação</option><option ${existente?.tipo==='Kickoff de projeto'?'selected':''}>Kickoff de projeto</option><option ${existente?.tipo==='Reunião executiva'?'selected':''}>Reunião executiva</option></select></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Modalidade</label><select class="form-select" id="v-modalidade"><option ${existente?.modalidade==='Presencial'?'selected':''}>Presencial</option><option ${existente?.modalidade==='Online'?'selected':''}>Online</option></select></div>
          <div class="form-group"><label class="form-label">Participantes</label><input class="form-input" id="v-participantes" placeholder="Nomes dos participantes" value="${Utils.escapeHtml(existente?.participantes||'')}"></div>
        </div>
        <div class="form-group"><label class="form-label">Objetivo</label><input class="form-input" id="v-objetivo" placeholder="Ex: Alinhamento de renovação" value="${Utils.escapeHtml(existente?.objetivo||'')}"></div>
        <div class="form-group"><label class="form-label">Resumo / Ata</label><textarea class="form-textarea" id="v-resumo" placeholder="O que foi discutido na visita...">${Utils.escapeHtml(existente?.resumo||'')}</textarea></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Pendências</label><textarea class="form-textarea" id="v-pendencias" style="min-height:60px">${Utils.escapeHtml(existente?.pendencias||'')}</textarea></div>
          <div class="form-group"><label class="form-label">Próximos passos</label><textarea class="form-textarea" id="v-proximos" style="min-height:60px">${Utils.escapeHtml(existente?.proximosPassos||'')}</textarea></div>
        </div>
      `,
      confirmLabel: isEdit ? 'Salvar alterações' : 'Registrar visita',
      onConfirm: () => {
        const data = Utils.qs('#v-data').value;
        if (!data) { Utils.toast('Informe a data da visita', 'warning'); return false; }
        const payload = {
          data, tipo: Utils.qs('#v-tipo').value, modalidade: Utils.qs('#v-modalidade').value,
          participantes: Utils.qs('#v-participantes').value.trim(), objetivo: Utils.qs('#v-objetivo').value.trim(),
          resumo: Utils.qs('#v-resumo').value.trim(), pendencias: Utils.qs('#v-pendencias').value.trim(),
          proximosPassos: Utils.qs('#v-proximos').value.trim(),
        };
        if (isEdit) Storage.updateVisita(cliente.cadastro.id, existente.id, payload);
        else Storage.addVisita(cliente.cadastro.id, payload);
        Utils.toast(isEdit ? 'Visita atualizada' : 'Visita registrada', 'success');
        // Re-renderiza a tela certa: página do cliente (se estivermos numa aba do
        // cliente) ou a lista global de Visitas (se o cadastro foi aberto a partir
        // dela). Antes, só o caso "página do cliente" era tratado — criar uma
        // visita a partir da lista global salvava os dados mas a tela ficava
        // desatualizada até o usuário navegar manualmente.
        if (document.querySelector('#tab-content')) {
          App.renderRoute('cliente', { id: cliente.cadastro.id, tab: 'visitas' });
        } else if (document.querySelector('#btn-nova-visita-global')) {
          App.renderRoute('visitas');
        }
        return true;
      }
    });
  }

  return { renderLista, renderCliente, abrirModalVisita };
})();
