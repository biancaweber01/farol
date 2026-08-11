/* ==========================================================================
   planos.js — Planos de Ação
   ==========================================================================
   Refinamento: o Plano passou a ter TÍTULO próprio (destaque visual real),
   independente da ORIGEM (Visita/SAC/Reunião/Solicitação do cliente/
   Identificação do CS/Outro). Quando a origem é uma Visita, o plano guarda
   a referência via OrigemRef (nunca duplicando dados da visita) e a tela
   permite "Abrir visita", reaproveitando a navegação já existente
   (App.goToCliente(id, 'visitas')). Tópicos ganharam Área Responsável,
   Responsável pela Ação, Prazo próprio, Observações e Data de Conclusão
   (automática) — ver AUDITORIA_PLANO_REFINAMENTO_ORIGEM_VISITA.md.
   ========================================================================== */

const Planos = (() => {

  /* ---------- Estado de filtro da lista global (Skill farol-dev: variável
     de módulo, nunca localStorage — preserva o filtro ao voltar de um
     registro para a lista, o mesmo motivo pelo qual a Carteira já faz
     isso hoje). filtroRapido: 'todos' | 'nao-iniciado' | 'em-andamento' |
     'concluido' | 'vencidos'. ---------- */
  let stateLista = FiltroLista.criarEstado(['origemTipo', 'responsavelCS', 'areaResponsavel'], { filtroRapido: 'todos' });

  const FILTROS_RAPIDOS = [
    { chave: 'todos', label: 'Todos' },
    { chave: 'nao-iniciado', label: 'Não iniciados' },
    { chave: 'em-andamento', label: 'Em andamento' },
    { chave: 'concluido', label: 'Concluídos' },
    { chave: 'vencidos', label: 'Vencidos' },
  ];

  function todosPlanos() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    let out = [];
    clientes.forEach(c => PlanoService.listarPorCliente(c).forEach(p => out.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome }, p))));
    return out;
  }

  /** Filtro rápido "Vencidos" e os 3 estados de status usam a mesma regra
   * de derivação já aprovada (plano.status), sem inventar nada novo aqui
   * — só decide qual comparação aplicar. "Vencidos" não é um valor de
   * status: é calculado (prazo vencido e ainda não concluído). */
  function aplicarFiltroRapido(planos, chave) {
    switch (chave) {
      case 'nao-iniciado': return planos.filter(p => p.status === 'Não iniciado');
      case 'em-andamento': return planos.filter(p => p.status === 'Em andamento');
      case 'concluido': return planos.filter(p => p.status === 'Concluído');
      case 'vencidos': return planos.filter(p => p.prazo && Utils.daysBetween(p.prazo) > 0 && p.status !== 'Concluído');
      default: return planos;
    }
  }

  function renderLista(root) {
    const todos = todosPlanos();

    // Regra aprovada: um plano aparece no filtro de Área se PELO MENOS 1
    // de seus tópicos tiver a área selecionada (agregação .some(), mesmo
    // padrão já usado pela derivação de status do plano).
    const filtrados = FiltroLista.aplicar(aplicarFiltroRapido(todos, stateLista.filtroRapido), stateLista, {
      buscaEm: ['titulo', 'clienteNome', 'responsavelCS'],
      campoData: 'criadoEm',
      camposAgregados: {
        areaResponsavel: (plano, area) => (plano.topicos || []).some(t => t.areaResponsavel === area),
      },
    });

    const abertos = todos.filter(p => p.status !== 'Concluído');
    const vencidos = abertos.filter(p => p.prazo && Utils.daysBetween(p.prazo) > 0);
    const responsaveis = Utils.uniq(todos.map(p => p.responsavelCS).filter(Boolean));
    const areas = Storage.getConfig().categoriasArea;

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Plano de Ação</h1><div class="page-subtitle">${abertos.length} plano(s) em aberto na carteira</div></div>
        <div class="page-header-actions"><button class="btn btn-primary" id="btn-novo-plano-global"><i class="fa-solid fa-plus"></i> Novo plano</button></div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Total de planos</div><div class="kpi-value">${todos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Em aberto</div><div class="kpi-value">${abertos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Vencidos</div><div class="kpi-value" style="color:var(--vermelho)">${vencidos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Concluídos</div><div class="kpi-value" style="color:var(--verde)">${todos.length - abertos.length}</div></div>
      </div>

      <div class="flex gap-2 mb-2" style="flex-wrap:wrap;">
        ${FILTROS_RAPIDOS.map(f => `<button class="btn btn-sm ${stateLista.filtroRapido===f.chave?'btn-primary':'btn-secondary'}" data-plano-rapido="${f.chave}">${f.label}</button>`).join('')}
      </div>

      ${FiltroLista.cabecalhoHtml(stateLista, 'Buscar por título, cliente ou responsável...')}

      <div class="text-xs text-muted mb-2">${filtrados.length} de ${todos.length} plano(s)</div>

      ${filtrados.length ? `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Cliente</th><th>Título do Plano</th><th>Origem</th><th>Responsável / CS</th><th>Prioridade</th><th>Prazo geral</th><th>Status</th><th>Progresso</th></tr></thead>
          <tbody>
            ${filtrados.sort((a,b)=>new Date(b.criadoEm)-new Date(a.criadoEm)).map(p => planoRowHtml(p)).join('')}
          </tbody>
        </table>
      </div>
      ` : `
      <div class="card"><div class="empty-state"><i class="fa-solid fa-list-check"></i><h4>Nenhum plano encontrado</h4><p>Ajuste os filtros ou crie um novo plano de ação.</p></div></div>
      `}
    `;
    Utils.qsa('tr[data-goto]', root).forEach(tr => tr.addEventListener('click', () => App.goToCliente(tr.dataset.goto, 'planos', tr.dataset.item)));
    Utils.qs('#btn-novo-plano-global').addEventListener('click', abrirSeletorClienteParaPlano);

    Utils.qsa('[data-plano-rapido]', root).forEach(btn => btn.addEventListener('click', () => {
      stateLista.filtroRapido = btn.dataset.planoRapido;
      renderLista(root);
    }));
    Utils.qs('[data-fl-busca]', root).addEventListener('input', (e) => {
      const selecaoAntes = FiltroLista.capturarSelecaoBusca(root);
      stateLista.busca = e.target.value;
      renderLista(root);
      FiltroLista.restaurarFocoBusca(root, selecaoAntes);
    });
    Utils.qs('[data-fl-abrir]', root).addEventListener('click', (e) => {
      FiltroLista.abrirPopover(e.currentTarget, stateLista, [
        { label: 'Origem', chave: 'origemTipo', valores: PlanoService.ORIGENS_VALIDAS },
        { label: 'Responsável / CS', chave: 'responsavelCS', valores: responsaveis },
        { label: 'Área responsável (via tópico)', chave: 'areaResponsavel', valores: areas },
      ], { mostrarPeriodo: true }, () => renderLista(root));
    });
    const btnLimpar = Utils.qs('[data-fl-limpar]', root);
    if (btnLimpar) btnLimpar.addEventListener('click', () => { FiltroLista.limpar(stateLista); renderLista(root); });
  }

  function planoRowHtml(p) {
    const vencido = p.prazo && Utils.daysBetween(p.prazo) > 0 && p.status !== 'Concluído';
    return `<tr data-goto="${p.clienteId}" data-item="${p.id}">
      <td>${Utils.escapeHtml(p.clienteNome)}</td>
      <td class="text-sm font-semibold truncate-1" style="max-width:220px">${Utils.escapeHtml(p.titulo || 'Plano de ação')}</td>
      <td class="text-sm">${Utils.escapeHtml(p.origemTipo || 'Outro')}</td>
      <td class="text-sm">${Utils.escapeHtml(p.responsavelCS || '—')}</td>
      <td>${prioridadeBadgePlano(p.prioridade)}</td>
      <td style="color:${vencido?'var(--vermelho)':'inherit'}">${p.prazo ? Utils.formatDate(p.prazo) : '—'} ${vencido?'<i class="fa-solid fa-triangle-exclamation"></i>':''}</td>
      <td>${statusPlanoBadge(p.status)}</td>
      <td><div class="progress-bar" style="width:80px"><div class="progress-bar-fill" style="width:${p.percentualConcluido||0}%;background:var(--primary)"></div></div></td>
    </tr>`;
  }

  function prioridadeBadgePlano(p) {
    const map = { 'Alta': { bg: '#FFEDD5', text: '#9A3412' }, 'Média': { bg: '#FEF9C3', text: '#854D0E' }, 'Baixa': { bg: '#F1F5F9', text: '#475569' } };
    const c = map[p] || map['Média'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}">${Utils.escapeHtml(p||'—')}</span>`;
  }

  function statusPlanoBadge(s) {
    const map = { 'Não iniciado': { bg:'#F1F5F9', text:'#475569' }, 'Em andamento': { bg:'#DBEAFE', text:'#1E40AF' }, 'Atrasado': { bg:'#FEE2E2', text:'#991B1B' }, 'Concluído': { bg:'#DCFCE7', text:'#166534' } };
    const c = map[s] || map['Não iniciado'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}">${Utils.escapeHtml(s||'—')}</span>`;
  }

  function abrirSeletorClienteParaPlano() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo).sort((a,b)=>a.cadastro.nome.localeCompare(b.cadastro.nome));
    Modal.open({
      title: 'Selecione o cliente',
      body: `<select class="form-select" id="sel-cliente-plano">${clientes.map(c=>`<option value="${c.cadastro.id}">${Utils.escapeHtml(c.cadastro.nome)}</option>`).join('')}</select>`,
      confirmLabel: 'Continuar',
      onConfirm: () => { abrirModalPlano(Storage.getClienteById(Utils.qs('#sel-cliente-plano').value)); return true; }
    });
  }

  function renderCliente(container, cliente, itemId) {
    const planos = PlanoService.listarPorCliente(cliente).sort((a,b)=>new Date(b.criadoEm)-new Date(a.criadoEm));
    container.innerHTML = `
      <div class="flex justify-between items-center mb-3">
        <div class="text-sm text-muted">${planos.length} plano(s) registrado(s)</div>
        <button class="btn btn-primary btn-sm" id="btn-novo-plano"><i class="fa-solid fa-plus"></i> Novo plano de ação</button>
      </div>
      ${planos.length ? planos.map(p => planoCardHtml(p, cliente)).join('') : `<div class="empty-state"><i class="fa-solid fa-list-check"></i><h4>Nenhum plano de ação</h4><p>Crie um plano para acompanhar ações estruturadas com este cliente.</p></div>`}
    `;
    Utils.qs('#btn-novo-plano').addEventListener('click', () => abrirModalPlano(cliente));
    Utils.qsa('[data-edit-plano]', container).forEach(btn => btn.addEventListener('click', () => {
      const p = PlanoService.listarPorCliente(cliente).find(x => x.id === btn.dataset.editPlano);
      abrirModalPlano(cliente, p);
    }));
    Utils.qsa('[data-del-plano]', container).forEach(btn => btn.addEventListener('click', () => {
      Modal.confirmDialog('Remover este plano de ação?', () => {
        Storage.deletePlano(cliente.cadastro.id, btn.dataset.delPlano);
        renderCliente(container, Storage.getClienteById(cliente.cadastro.id));
      });
    }));
    Utils.qsa('[data-add-comentario]', container).forEach(btn => btn.addEventListener('click', () => {
      const input = container.querySelector(`[data-comentario-input="${btn.dataset.addComentario}"]`);
      const texto = input.value.trim();
      if (!texto) return;
      Storage.addComentarioPlano(cliente.cadastro.id, btn.dataset.addComentario, texto);
      renderCliente(container, Storage.getClienteById(cliente.cadastro.id));
    }));
    Utils.qsa('[data-abrir-visita]', container).forEach(btn => btn.addEventListener('click', (e) => {
      e.preventDefault();
      App.goToCliente(cliente.cadastro.id, 'visitas');
    }));
    // Navegação "clicar no plano na lista global" (ver js/app.js,
    // Utils.destacarElemento) — rola até o card e aplica destaque
    // temporário, sem abrir nenhum modal. Só age quando `itemId` foi
    // informado; navegação normal pela sidebar não passa por aqui.
    if (itemId) Utils.destacarElemento(`plano-${itemId}`);
  }

  /** Card do plano — Título em destaque real (não mais o Evento/Origem),
   * linha de metadado "Origem: [tipo] · [data] · [responsável]" com o
   * link "Abrir visita" quando aplicável, resumo de tópicos, e prazo
   * geral — exatamente o formato aprovado. */
  function planoCardHtml(p, cliente) {
    const vencido = p.prazo && Utils.daysBetween(p.prazo) > 0 && p.status !== 'Concluído';
    const topicos = p.topicos || [];
    const concluidos = topicos.filter(t => t.status === 'Concluído').length;
    const visita = cliente ? PlanoService.visitaRelacionada(cliente, p) : null;

    return `<div class="card mb-3" id="plano-${p.id}">
      <div class="flex justify-between items-start">
        <div style="flex:1">
          <div class="flex items-center gap-2" style="flex-wrap:wrap;">
            <span class="font-semibold" style="font-size:15px;">${Utils.escapeHtml(p.titulo || 'Plano de ação')}</span>
            ${prioridadeBadgePlano(p.prioridade)}
            ${statusPlanoBadge(p.status)}
          </div>
          <div class="text-xs text-muted mt-1">
            Origem: ${Utils.escapeHtml(p.origemTipo || 'Outro')}${p.data ? ` · ${Utils.formatDate(p.data)}` : ''}${p.responsavelCS ? ` · ${Utils.escapeHtml(p.responsavelCS)}` : ''}
            ${visita ? ` · <a href="#" data-abrir-visita="${p.id}">Abrir visita <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:9px;"></i></a>` : ''}
          </div>
          <div class="text-xs text-muted mt-1">${topicos.length} tópico(s) · ${concluidos} concluído(s) · ${p.percentualConcluido||0}%</div>
        </div>
        <div class="flex gap-1">
          <button class="icon-btn-card btn-sm" data-edit-plano="${p.id}" style="width:28px;height:28px;"><i class="fa-solid fa-pen text-xs"></i></button>
          <button class="icon-btn-card btn-sm" data-del-plano="${p.id}" style="width:28px;height:28px;"><i class="fa-solid fa-trash text-xs"></i></button>
        </div>
      </div>
      <div class="mt-3">
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${p.percentualConcluido||0}%;background:var(--primary)"></div></div>
      </div>
      <div class="flex gap-4 text-xs text-muted mt-3" style="flex-wrap:wrap;">
        <span style="color:${vencido?'var(--vermelho)':'inherit'}">Prazo geral: <strong>${p.prazo?Utils.formatDate(p.prazo):'—'}</strong> ${vencido?'<i class="fa-solid fa-triangle-exclamation"></i>':''}</span>
      </div>
      <div class="divider"></div>
      <div class="text-xs font-semibold text-muted mb-2">Tópicos (${topicos.length})</div>
      ${topicos.map(t => topicoDetailsHtml(t)).join('')}
      <div class="divider"></div>
      <div class="text-xs font-semibold text-muted mb-2">Comentários (${(p.comentarios||[]).length})</div>
      ${(p.comentarios||[]).map(c => `<div class="text-sm mb-2"><strong>${Utils.escapeHtml(c.autor)}</strong> <span class="text-xs text-faint">${Utils.formatDate(c.data, {withTime:true})}</span><br>${Utils.escapeHtml(c.texto)}</div>`).join('')}
      <div class="flex gap-2 mt-2">
        <input class="form-input" data-comentario-input="${p.id}" placeholder="Adicionar comentário..." style="flex:1">
        <button class="btn btn-secondary btn-sm" data-add-comentario="${p.id}">Enviar</button>
      </div>
    </div>`;
  }

  /** Um tópico em bloco recolhível/expansível (<details> nativo do HTML).
   * Estado recolhido mostra exatamente: Título | Área responsável | Prazo
   * | Prioridade | Status — formato aprovado. */
  function topicoDetailsHtml(t) {
    const vencido = t.prazo && Utils.daysBetween(t.prazo) > 0 && t.status !== 'Concluído';
    return `<details class="topico-plano-details mb-2">
      <summary class="topico-plano-summary">
        <span class="font-semibold text-sm">${Utils.escapeHtml(t.titulo || 'Tópico sem título')}</span>
        <span class="text-xs text-muted">${Utils.escapeHtml(t.areaResponsavel || '—')}</span>
        <span class="text-xs" style="color:${vencido?'var(--vermelho)':'var(--text-muted)'}">${t.prazo ? Utils.formatDate(t.prazo) : '—'}</span>
        ${prioridadeBadgePlano(PlanoService._prioridadeTopico(t))}
        ${statusPlanoBadge(t.status)}
      </summary>
      <div class="topico-plano-body">
        ${t.responsavelAcao ? `<div class="text-sm mb-2"><strong>Responsável pela Ação:</strong> ${Utils.escapeHtml(t.responsavelAcao)}</div>` : ''}
        ${t.apontamentosDaArea ? `<div class="text-sm mb-2"><strong>Apontamentos da Área:</strong> ${Utils.escapeHtml(t.apontamentosDaArea)}</div>` : ''}
        ${t.problemaIdentificado ? `<div class="text-sm mb-2"><strong>Problema Identificado:</strong> ${Utils.escapeHtml(t.problemaIdentificado)}</div>` : ''}
        ${t.causa ? `<div class="text-sm mb-2"><strong>Causa:</strong> ${Utils.escapeHtml(t.causa)}</div>` : ''}
        ${PlanoService._acaoTopico(t) ? `<div class="text-sm mb-2"><strong>Ação / Solução Proposta:</strong> ${Utils.escapeHtml(PlanoService._acaoTopico(t))}</div>` : ''}
        ${t.observacoes ? `<div class="text-sm mb-2"><strong>Observações:</strong> ${Utils.escapeHtml(t.observacoes)}</div>` : ''}
        ${t.dataConclusao ? `<div class="text-xs text-muted">Concluído em ${Utils.formatDate(t.dataConclusao)}</div>` : ''}
        ${!t.apontamentosDaArea && !t.problemaIdentificado && !t.causa && !PlanoService._acaoTopico(t) && !t.observacoes ? '<div class="text-sm text-muted">Nenhum detalhe registrado ainda.</div>' : ''}
      </div>
    </details>`;
  }

  const PRIORIDADES = ['Alta', 'Média', 'Baixa'];

  function topicoFormHtml(t, indice) {
    t = t || {};
    const config = Storage.getConfig();
    const statusTopico = PlanoService.STATUS_VALIDOS;
    return `<div class="topico-plano-form card mb-2" data-topico-form="${indice}">
      <div class="flex justify-between items-start mb-2">
        <div class="text-xs font-semibold text-muted" style="text-transform:uppercase;">Tópico ${indice + 1}</div>
        <button type="button" class="icon-btn btn-sm" data-remove-topico="${indice}" style="width:24px;height:24px;" title="Remover tópico"><i class="fa-solid fa-trash text-xs"></i></button>
      </div>
      <div class="form-group"><label class="form-label">Título do tópico *</label><input class="form-input" data-topico-campo="titulo" data-topico-idx="${indice}" value="${Utils.escapeHtml(t.titulo||'')}" placeholder="Ex: Declaração de Matrícula / Semestre Atual"></div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Área responsável *</label>
          <select class="form-select" data-topico-campo="areaResponsavel" data-topico-idx="${indice}">
            <option value="">Selecione...</option>
            ${config.categoriasArea.map(a => `<option ${t.areaResponsavel===a?'selected':''}>${Utils.escapeHtml(a)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label class="form-label">Responsável pela ação</label><input class="form-input" data-topico-campo="responsavelAcao" data-topico-idx="${indice}" value="${Utils.escapeHtml(t.responsavelAcao||'')}"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Prazo do tópico *</label><input class="form-input" type="date" data-topico-campo="prazo" data-topico-idx="${indice}" value="${t.prazo||''}"></div>
        <div class="form-group">
          <label class="form-label">Prioridade</label>
          <select class="form-select" data-topico-campo="prioridade" data-topico-idx="${indice}">
            ${PRIORIDADES.map(u => `<option ${(PlanoService._prioridadeTopico(t)===u)?'selected':''}>${u}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Status</label>
        <select class="form-select" data-topico-campo="status" data-topico-idx="${indice}">
          ${statusTopico.map(s => `<option ${((t.status||'Não iniciado')===s)?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label class="form-label">Apontamentos da Área</label><textarea class="form-textarea" data-topico-campo="apontamentosDaArea" data-topico-idx="${indice}" style="min-height:50px">${Utils.escapeHtml(t.apontamentosDaArea||'')}</textarea></div>
      <div class="form-group"><label class="form-label">Problema Identificado</label><textarea class="form-textarea" data-topico-campo="problemaIdentificado" data-topico-idx="${indice}" style="min-height:50px">${Utils.escapeHtml(t.problemaIdentificado||'')}</textarea></div>
      <div class="form-group"><label class="form-label">Causa</label><textarea class="form-textarea" data-topico-campo="causa" data-topico-idx="${indice}" style="min-height:50px">${Utils.escapeHtml(t.causa||'')}</textarea></div>
      <div class="form-group"><label class="form-label">Ação / Solução Proposta</label><textarea class="form-textarea" data-topico-campo="acaoSolucaoProposta" data-topico-idx="${indice}" style="min-height:50px">${Utils.escapeHtml(PlanoService._acaoTopico(t))}</textarea></div>
      <div class="form-group"><label class="form-label">Observações</label><textarea class="form-textarea" data-topico-campo="observacoes" data-topico-idx="${indice}" style="min-height:40px">${Utils.escapeHtml(t.observacoes||'')}</textarea></div>
    </div>`;
  }

  function abrirModalPlano(cliente, existente) {
    const isEdit = !!existente;
    let topicosState = isEdit && existente.topicos && existente.topicos.length
      ? existente.topicos.map(t => Object.assign({}, t))
      : [{}];

    function renderTopicosNoModal() {
      const container = Utils.qs('#topicos-plano-container');
      if (!container) return;
      container.innerHTML = topicosState.map((t, i) => topicoFormHtml(t, i)).join('');
      ligarEventosTopicos();
    }

    function ligarEventosTopicos() {
      Utils.qsa('[data-topico-campo]').forEach(campo => {
        campo.addEventListener('input', () => {
          const idx = parseInt(campo.dataset.topicoIdx, 10);
          topicosState[idx] = topicosState[idx] || {};
          topicosState[idx][campo.dataset.topicoCampo] = campo.value;
        });
      });
      Utils.qsa('[data-remove-topico]').forEach(btn => btn.addEventListener('click', () => {
        if (topicosState.length <= 1) { Utils.toast('O plano precisa de pelo menos 1 tópico', 'warning'); return; }
        topicosState.splice(parseInt(btn.dataset.removeTopico, 10), 1);
        renderTopicosNoModal();
      }));
    }

    function atualizarVisibilidadeVisita() {
      const origemSelecionada = Utils.qs('#p-origem-tipo').value;
      const wrap = Utils.qs('#p-visita-relacionada-wrap');
      if (wrap) wrap.style.display = origemSelecionada === 'Visita' ? '' : 'none';
    }

    const visitas = VisitaService.listarPorCliente(cliente);
    const origemAtual = existente?.origem;

    Modal.open({
      title: isEdit ? 'Editar Plano de Ação' : 'Novo Plano de Ação',
      wide: true,
      body: `
        <div class="form-group"><label class="form-label">Título do Plano *</label><input class="form-input" id="p-titulo" value="${Utils.escapeHtml(existente?.titulo||'')}" placeholder="Ex: Regularização de Documentação Acadêmica"></div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Origem do Plano</label>
            <select class="form-select" id="p-origem-tipo">
              ${PlanoService.ORIGENS_VALIDAS.map(o => `<option ${(existente?.origemTipo||'Outro')===o?'selected':''}>${o}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Data</label><input class="form-input" type="date" id="p-data" value="${existente?.data||''}"></div>
        </div>
        <div class="form-group" id="p-visita-relacionada-wrap" style="display:none;">
          <label class="form-label">Visita relacionada (opcional)</label>
          <select class="form-select" id="p-visita-id">
            <option value="">Nenhuma</option>
            ${visitas.map(v => `<option value="${v.id}" ${origemAtual && origemAtual.tipo==='visita' && origemAtual.id===v.id ? 'selected' : ''}>${Utils.formatDate(v.data)} — ${Utils.escapeHtml(v.tipo||'Visita')}</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Responsável / CS</label><input class="form-input" id="p-responsavel-cs" value="${Utils.escapeHtml(existente?.responsavelCS||'')}"></div>
          <div class="form-group"><label class="form-label">Prazo geral (opcional)</label><input class="form-input" type="date" id="p-prazo" value="${existente?.prazo||''}"></div>
        </div>
        <div class="divider"></div>
        <div class="flex justify-between items-center mb-2">
          <div class="card-title" style="margin:0;">Tópicos</div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-add-topico"><i class="fa-solid fa-plus"></i> Adicionar tópico</button>
        </div>
        <div id="topicos-plano-container"></div>
      `,
      confirmLabel: isEdit ? 'Salvar alterações' : 'Criar plano',
      onConfirm: () => {
        const titulo = Utils.qs('#p-titulo').value.trim();
        if (!titulo) { Utils.toast('Informe o título do plano', 'warning'); return false; }

        const topicosValidos = topicosState.filter(t => (t.titulo || '').trim());
        if (!topicosValidos.length) { Utils.toast('Informe o título de pelo menos 1 tópico', 'warning'); return false; }
        const semAreaOuPrazo = topicosValidos.find(t => !(t.areaResponsavel || '').trim() || !(t.prazo || '').trim());
        if (semAreaOuPrazo) { Utils.toast('Preencha Área responsável e Prazo em todos os tópicos', 'warning'); return false; }

        const origemTipo = Utils.qs('#p-origem-tipo').value;
        const visitaId = origemTipo === 'Visita' ? Utils.qs('#p-visita-id').value : '';
        const origem = visitaId ? OrigemRef.criar('visita', visitaId) : null;

        const payloadPlano = {
          titulo,
          origemTipo,
          origem,
          data: Utils.qs('#p-data').value,
          responsavelCS: Utils.qs('#p-responsavel-cs').value.trim(),
          prazo: Utils.qs('#p-prazo').value,
        };

        if (isEdit) {
          Storage.updatePlano(cliente.cadastro.id, existente.id, payloadPlano);
          Storage.atualizarTopicosPlano(cliente.cadastro.id, existente.id, topicosValidos);
        } else {
          const criado = Storage.addPlano(cliente.cadastro.id, Object.assign({}, payloadPlano, { topicos: topicosValidos }));
          if (criado) Storage.atualizarTopicosPlano(cliente.cadastro.id, criado.id, topicosValidos);
        }

        Utils.toast(isEdit ? 'Plano atualizado' : 'Plano criado com sucesso', 'success');
        // Re-renderiza a tela certa (página do cliente ou lista global de Planos) —
        // ver explicação equivalente em visitas.js.
        if (document.querySelector('#tab-content')) {
          App.renderRoute('cliente', { id: cliente.cadastro.id, tab: 'planos' });
        } else if (document.querySelector('#btn-novo-plano-global')) {
          App.renderRoute('planos');
        }
        return true;
      }
    });

    renderTopicosNoModal();
    atualizarVisibilidadeVisita();
    Utils.qs('#p-origem-tipo').addEventListener('change', atualizarVisibilidadeVisita);
    Utils.qs('#btn-add-topico').addEventListener('click', () => {
      topicosState.push({});
      renderTopicosNoModal();
    });
  }

  return { renderLista, renderCliente, abrirModalPlano, todosPlanos };
})();
