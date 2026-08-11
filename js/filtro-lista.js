/* ==========================================================================
   filtro-lista.js — FiltroLista
   ==========================================================================
   Componente reutilizável de UI/estado para filtros contextuais das listas
   dos módulos de Operação (Plano de Ação, Visitas, e futuramente SACs,
   Sinais de Risco, Agenda). Generaliza o padrão que já existia, informal,
   dentro de Clientes.renderCarteira (state.search + state.filters +
   applyFiltersSort) — a Carteira não foi alterada, este arquivo só
   extrai o mesmo conceito para ser compartilhado.

   NÃO é um Service de domínio: não conhece Plano, Visita, SAC ou qualquer
   entidade — só sabe combinar busca textual + grupos de múltipla escolha
   + filtro de período sobre uma lista de objetos genéricos, e desenhar o
   popover correspondente. Cada tela decide seus próprios campos.

   Combinação: AND entre grupos diferentes, OR entre valores do mesmo
   grupo (múltipla seleção) — igual ao padrão já usado na Carteira.
   ========================================================================== */

const FiltroLista = (() => {

  /** Cria um estado de filtro vazio. `grupos` é a lista de chaves de
   * filtro de múltipla escolha que esta tela vai usar (ex: ['status',
   * 'prioridade']) — cada uma nasce como array vazio. `estado` vive como
   * variável de módulo de quem o instancia (ex: `let state = {...}` em
   * planos.js), nunca em localStorage — é assim que o filtro continua
   * aplicado ao voltar de um registro para a lista, sem nenhum código
   * extra: a variável de módulo simplesmente não é recriada a cada render. */
  function criarEstado(grupos, extras = {}) {
    const filtros = {};
    grupos.forEach(g => { filtros[g] = []; });
    return Object.assign({ busca: '', filtros, periodoInicio: '', periodoFim: '' }, extras);
  }

  /** Aplica busca + filtros de múltipla escolha + período sobre `linhas`.
   * `opcoes.buscaEm` é a lista de campos (string) onde a busca textual
   * procura. `opcoes.camposAgregados` (opcional) descreve campos de
   * filtro cujo valor não vive na própria linha, mas precisa ser checado
   * com `.some()` sobre uma sub-lista (ex: Área responsável, que vive em
   * `plano.topicos[].areaResponsavel`, não em `plano.areaResponsavel`) —
   * formato: { chaveDoFiltro: (linha, valorSelecionado) => boolean }.
   * `opcoes.campoData` é o nome do campo usado pelo filtro de período. */
  function aplicar(linhas, estado, opcoes = {}) {
    let out = linhas;

    if (estado.busca && estado.busca.trim()) {
      const q = estado.busca.trim().toLowerCase();
      const campos = opcoes.buscaEm || [];
      out = out.filter(l => campos.some(c => String(l[c] || '').toLowerCase().includes(q)));
    }

    Object.keys(estado.filtros || {}).forEach(chave => {
      const selecionados = estado.filtros[chave];
      if (!selecionados || !selecionados.length) return;
      const agregado = opcoes.camposAgregados && opcoes.camposAgregados[chave];
      out = out.filter(linha => selecionados.some(valor => agregado ? agregado(linha, valor) : linha[chave] === valor));
    });

    if (opcoes.campoData && (estado.periodoInicio || estado.periodoFim)) {
      out = out.filter(l => {
        const valor = l[opcoes.campoData];
        if (!valor) return false;
        if (estado.periodoInicio && valor < estado.periodoInicio) return false;
        if (estado.periodoFim && valor > estado.periodoFim) return false;
        return true;
      });
    }

    if (opcoes.filtroEspecial) out = out.filter(l => opcoes.filtroEspecial(l, estado));

    return out;
  }

  /** Conta quantos valores estão selecionados em todos os grupos, mais
   * período (se preenchido) e o filtro rápido especial (se ativo) — o
   * número exibido no botão "Filtros (N)". Busca textual não conta aqui:
   * ela já tem seu próprio campo visível, não precisa duplicar contagem. */
  function contarAtivos(estado) {
    let n = Object.values(estado.filtros || {}).reduce((acc, v) => acc + (v ? v.length : 0), 0);
    if (estado.periodoInicio || estado.periodoFim) n += 1;
    if (estado.filtroRapido && estado.filtroRapido !== 'todos') n += 1;
    return n;
  }

  /** Zera busca, todos os grupos, período e filtro rápido — preserva
   * ordenação/paginação caso a tela tenha (nenhuma das duas existe hoje
   * em Planos/Visitas, mas o método já não as toca, para não quebrar se
   * forem adicionadas depois). */
  function limpar(estado) {
    estado.busca = '';
    Object.keys(estado.filtros || {}).forEach(k => { estado.filtros[k] = []; });
    estado.periodoInicio = '';
    estado.periodoFim = '';
    estado.filtroRapido = 'todos';
  }

  /** Gera o HTML de um grupo de checkbox (múltipla escolha) — mesmo
   * conceito de `filterGroup` já usado em Clientes.renderCarteira. */
  function grupoCheckbox(label, chave, valores, estado) {
    return `<div class="mb-2">
      <div class="text-xs font-semibold text-muted mb-1">${label}</div>
      ${valores.map(v => `<label class="checkbox-row"><input type="checkbox" data-flgroup="${chave}" value="${Utils.escapeHtml(v)}" ${estado.filtros[chave]?.includes(v)?'checked':''}> <span class="text-sm">${Utils.escapeHtml(v)}</span></label>`).join('')}
    </div>`;
  }

  /** Posiciona o popover ancorado ao botão que o abriu — mesma lógica já
   * usada em Clientes.positionPopover, replicada aqui (não exposta em
   * Utils) para não precisar alterar clientes.js. */
  function posicionarPopover(pop, anchor) {
    pop.style.position = 'fixed';
    const rect = anchor.getBoundingClientRect();
    pop.style.top = (rect.bottom + 6) + 'px';
    pop.style.left = Math.min(rect.left, window.innerWidth - 310) + 'px';
  }

  /** Abre o popover de filtros, ancorado no botão. `definicaoGrupos` é um
   * array de { label, chave, valores } — cada tela decide seus próprios
   * campos. `opcoes.mostrarPeriodo` (bool) adiciona os dois campos de
   * data no fim do popover. `aoAplicar` é chamado depois de "Aplicar"
   * atualizar `estado` — normalmente um re-render da tela. */
  function abrirPopover(anchor, estado, definicaoGrupos, opcoes, aoAplicar) {
    Utils.qsa('.popover').forEach(p => p.remove());
    const mostrarPeriodo = !!(opcoes && opcoes.mostrarPeriodo);
    const pop = Utils.el(`<div class="popover filtro-lista-popover" style="width:290px;">
      ${definicaoGrupos.map(g => grupoCheckbox(g.label, g.chave, g.valores, estado)).join('')}
      ${mostrarPeriodo ? `
        <div class="divider"></div>
        <div class="text-xs font-semibold text-muted mb-1">Período de criação</div>
        <div class="flex gap-2 mb-2">
          <input type="date" class="form-input" id="flp-periodo-inicio" value="${estado.periodoInicio||''}" style="font-size:12px;">
          <input type="date" class="form-input" id="flp-periodo-fim" value="${estado.periodoFim||''}" style="font-size:12px;">
        </div>
      ` : ''}
      <div class="divider"></div>
      <button class="btn btn-primary btn-sm w-full" id="flp-aplicar">Aplicar</button>
    </div>`);
    posicionarPopover(pop, anchor);
    document.body.appendChild(pop);
    Utils.qs('#flp-aplicar', pop).addEventListener('click', () => {
      Utils.qsa('input[type=checkbox][data-flgroup]', pop).forEach(chk => {
        const grupo = chk.dataset.flgroup;
        estado.filtros[grupo] = estado.filtros[grupo] || [];
        if (chk.checked) { if (!estado.filtros[grupo].includes(chk.value)) estado.filtros[grupo].push(chk.value); }
        else { estado.filtros[grupo] = estado.filtros[grupo].filter(v => v !== chk.value); }
      });
      if (mostrarPeriodo) {
        estado.periodoInicio = Utils.qs('#flp-periodo-inicio', pop).value;
        estado.periodoFim = Utils.qs('#flp-periodo-fim', pop).value;
      }
      pop.remove();
      aoAplicar();
    });
    setTimeout(() => document.addEventListener('click', function fechar(e) {
      if (!pop.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) { pop.remove(); document.removeEventListener('click', fechar); }
    }, { once: false }), 10);
  }

  /** HTML do cabeçalho padrão de filtro: busca local + botão Filtros
   * (com contador) + botão Limpar filtros — o "[Buscar nesta tela]
   * [Filtros] [Limpar filtros]" pedido. Cada tela injeta isso acima da
   * sua tabela e liga os próprios listeners (busca via `data-fl-busca`,
   * botão de abrir popover via `data-fl-abrir`, limpar via `data-fl-limpar`). */
  /** Restaura foco e posição do cursor no campo de busca depois de um
   * re-render via innerHTML — que destrói o <input> antigo e cria um
   * novo, fazendo o navegador perder o foco (causa real confirmada por
   * teste: digitar 1 letra já perdia o foco). Não é foco artificial: é a
   * mesma posição de cursor que existia no elemento antigo, aplicada ao
   * elemento novo que ocupou o lugar dele no DOM. `selecaoAntes` vem de
   * `capturarSelecaoBusca`, chamada ANTES do re-render (o elemento antigo
   * só existe até esse momento). */
  function restaurarFocoBusca(root, selecaoAntes) {
    if (!selecaoAntes) return;
    const input = Utils.qs('[data-fl-busca]', root);
    if (!input) return;
    input.focus();
    const pos = Math.min(selecaoAntes.pos, input.value.length);
    input.setSelectionRange(pos, pos);
  }

  /** Captura a posição atual do cursor no campo de busca — chamada ANTES
   * do re-render que vai destruir o elemento, para poder restaurar depois. */
  function capturarSelecaoBusca(root) {
    const input = Utils.qs('[data-fl-busca]', root);
    if (!input || document.activeElement !== input) return null;
    return { pos: input.selectionStart };
  }

  function cabecalhoHtml(estado, placeholderBusca) {
    const n = contarAtivos(estado);
    return `<div class="flex gap-2 mb-3" style="flex-wrap:wrap;">
      <div class="topbar-search" style="max-width:280px;flex:1;">
        <i class="fa-solid fa-magnifying-glass icon-search"></i>
        <input class="form-input" data-fl-busca placeholder="${Utils.escapeHtml(placeholderBusca)}" value="${Utils.escapeHtml(estado.busca||'')}" style="padding-left:34px;">
      </div>
      <button class="btn btn-secondary btn-sm" data-fl-abrir><i class="fa-solid fa-filter"></i> Filtros${n ? ` (${n})` : ''}</button>
      ${n ? `<button class="btn btn-ghost btn-sm" data-fl-limpar><i class="fa-solid fa-xmark"></i> Limpar filtros</button>` : ''}
    </div>`;
  }

  return { criarEstado, aplicar, contarAtivos, limpar, abrirPopover, cabecalhoHtml, capturarSelecaoBusca, restaurarFocoBusca };
})();
