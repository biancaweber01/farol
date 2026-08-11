/* ==========================================================================
   app.js — Núcleo da aplicação: shell, router, sidebar, topbar, tema
   ========================================================================== */

const App = (() => {

  const ROUTES = [
    { id: 'meu-dia', label: 'Meu Dia', icon: 'fa-sun', section: 'principal' },
    { id: 'minha-carteira', label: 'Minha Carteira', icon: 'fa-house', section: 'principal' },
    { id: 'dashboard', label: 'Dashboard', icon: 'fa-gauge-high', section: 'principal' },
    { id: 'dashboard-executivo', label: 'Dashboard Executivo', icon: 'fa-chart-pie', section: 'principal' },
    { id: 'carteira', label: 'Carteira', icon: 'fa-table-list', section: 'operacao' },
    { id: 'agenda', label: 'Agenda', icon: 'fa-calendar-days', section: 'operacao' },
    { id: 'visitas', label: 'Visitas', icon: 'fa-person-walking-arrow-right', section: 'operacao' },
    { id: 'timeline', label: 'Timeline', icon: 'fa-timeline', section: 'operacao' },
    { id: 'planos', label: 'Plano de Ação', icon: 'fa-list-check', section: 'operacao' },
    { id: 'sacs', label: 'SACs', icon: 'fa-headset', section: 'operacao' },
    { id: 'riscos', label: 'Sinais de Risco', icon: 'fa-triangle-exclamation', section: 'operacao' },
    { id: 'farol', label: 'Farol da Carteira', icon: 'fa-traffic-light', section: 'inteligencia' },
    { id: 'health-score', label: 'Health Score', icon: 'fa-heart-pulse', section: 'inteligencia' },
    { id: 'insights', label: 'Insights', icon: 'fa-lightbulb', section: 'inteligencia' },
    { id: 'relatorios', label: 'Relatórios', icon: 'fa-chart-column', section: 'inteligencia' },
    { id: 'importar', label: 'Importar', icon: 'fa-file-import', section: 'sistema' },
    { id: 'configuracoes', label: 'Configurações', icon: 'fa-gear', section: 'sistema' },
  ];

  const SECTION_LABELS = {
    principal: 'Principal',
    operacao: 'Operação',
    inteligencia: 'Inteligência',
    sistema: 'Sistema',
  };

  let currentRoute = 'meu-dia';
  let currentParams = {};

  function init() {
    Storage.load();
    applyTheme();
    renderShell();
    navigate(location.hash ? location.hash.replace('#/', '') : 'meu-dia');
    window.addEventListener('hashchange', () => {
      const route = location.hash.replace('#/', '') || 'meu-dia';
      renderRoute(route);
    });
  }

  const APP_NAME = 'Farol';
  const APP_SUBTITLE = 'Central de Gestão Customer Success';
  const APP_VERSION = 'Preview v0.8.0';

  function renderShell() {
    document.getElementById('app').innerHTML = `
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-brand">
          <div class="brand-lyceum-logo-wrap">
            <img class="brand-lyceum-logo" src="assets/branding/lyceum-logo.webp" alt="Lyceum">
          </div>
          <div class="brand-divider"></div>
          <div class="brand-text">
            <strong>${APP_NAME}</strong>
            <span>${APP_SUBTITLE}</span>
          </div>
        </div>
        <nav id="sidebar-nav"></nav>
        <div class="sidebar-footer">
          <div class="nav-item" id="nav-theme-toggle">
            <i class="fa-solid fa-circle-half-stroke"></i>
            <span id="theme-toggle-label">Modo escuro</span>
          </div>
          <div class="sidebar-version">${APP_NAME} ${APP_VERSION}</div>
        </div>
      </aside>
      <div class="main-area">
        <header class="topbar">
          <button class="icon-btn" id="btn-mobile-menu"><i class="fa-solid fa-bars"></i></button>
          <div class="topbar-search">
            <i class="fa-solid fa-magnifying-glass icon-search"></i>
            <input type="text" id="global-search" placeholder="Buscar cliente...(Ctrl+K)" autocomplete="off">
            <div id="global-search-results"></div>
          </div>
          <div class="topbar-actions">
            <button class="icon-btn" id="btn-quick-add" title="Adicionar"><i class="fa-solid fa-plus"></i></button>
            <button class="icon-btn" title="Notificações" id="btn-notif"><i class="fa-solid fa-bell"></i></button>
            <div class="avatar" title="Usuário atual" id="topbar-avatar">BW</div>
          </div>
        </header>
        <main class="content" id="content"></main>
      </div>
      <div id="toast-container"></div>
      <div id="modal-root"></div>
    `;
    renderSidebarNav();
    Utils.qs('#nav-theme-toggle').addEventListener('click', toggleTheme);
    Utils.qs('#global-search').addEventListener('input', Utils.debounce(onGlobalSearch, 180));
    Utils.qs('#btn-quick-add').addEventListener('click', () => Clientes.abrirModalNovoCliente());
    const config = Storage.getConfig();
    Utils.qs('#topbar-avatar').textContent = Utils.initials(config.usuarioAtual);
    Utils.qs('#topbar-avatar').title = config.usuarioAtual;

    // Achado de responsividade corrigido durante a revisão de UX da v0.9.0:
    // o botão já existia no HTML, mas nunca havia JS que o conectasse à
    // sidebar — abaixo de 900px a navegação inteira ficava inacessível
    // (ver também o CSS correspondente). Fecha automaticamente ao navegar
    // ou ao clicar fora, mesmo padrão de qualquer menu mobile.
    const sidebar = Utils.qs('#sidebar');
    Utils.qs('#btn-mobile-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      sidebar.classList.toggle('mobile-open');
    });
    sidebar.addEventListener('click', (e) => {
      if (e.target.closest('.nav-item')) sidebar.classList.remove('mobile-open');
    });
    document.addEventListener('click', (e) => {
      if (sidebar.classList.contains('mobile-open') && !sidebar.contains(e.target) && e.target.id !== 'btn-mobile-menu') {
        sidebar.classList.remove('mobile-open');
      }
    });
  }

  function renderSidebarNav() {
    const nav = Utils.qs('#sidebar-nav');
    const sections = ['principal', 'operacao', 'inteligencia', 'sistema'];
    let html = '';
    sections.forEach(sec => {
      html += `<div class="nav-section-label">${SECTION_LABELS[sec]}</div>`;
      ROUTES.filter(r => r.section === sec).forEach(r => {
        html += `<div class="nav-item" data-route="${r.id}"><i class="fa-solid ${r.icon}"></i><span>${r.label}</span><span class="nav-badge" data-badge="${r.id}" style="display:none"></span></div>`;
      });
    });
    nav.innerHTML = html;
    Utils.qsa('.nav-item[data-route]', nav).forEach(item => {
      item.addEventListener('click', () => navigate(item.dataset.route));
    });
    updateSidebarBadges();
  }

  function updateSidebarBadges() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    const criticosCount = clientes.filter(c => {
      const snap = Storage.getUltimoSnapshot(c);
      return snap && (snap.farol === 'Vermelho' || snap.farol === 'Crítico');
    }).length;
    const sacsAbertosCount = clientes.reduce((acc, c) => acc + (c.sacs || []).filter(s => s.status !== 'Encerrado' && s.status !== 'Resolvido').length, 0);
    const riscosCriticosCount = clientes.reduce((acc, c) => acc + RiscoService.listarAtivosPorCliente(c).filter(s => s.gravidade === 'Crítica').length, 0);

    setBadge('farol', criticosCount, true);
    setBadge('sacs', sacsAbertosCount, sacsAbertosCount > 0);
    setBadge('riscos', riscosCriticosCount, true);
  }

  function setBadge(routeId, value, danger) {
    const el = Utils.qs(`[data-badge="${routeId}"]`);
    if (!el) return;
    if (value > 0) {
      el.textContent = value;
      el.style.display = 'inline-block';
      el.classList.toggle('danger', !!danger);
    } else {
      el.style.display = 'none';
    }
  }

  function navigate(route, params = {}) {
    const idAnterior = currentParams && currentParams.id;
    location.hash = `/${route}`;
    currentParams = params;
    renderRoute(route, params, idAnterior);
  }

  function renderRoute(route, params, idAnteriorExplicito) {
    // Correção de UX: trocar de aba dentro da Página do Cliente reutiliza
    // esta mesma função (goToCliente -> navigate -> renderRoute), então o
    // reset de scroll precisa ser condicional, não incondicional como
    // antes — senão toda troca de aba jogava a página de volta ao topo.
    // Só reseta quando a ROTA muda (navegação real entre telas) ou quando,
    // permanecendo em 'cliente', o ID do cliente muda (abrir outro cliente
    // a partir da busca global ou de um badge, por exemplo) — nos dois
    // casos o usuário está "chegando" em algo novo. Trocar só de aba no
    // mesmo cliente não muda nem a rota nem o id, então preserva o scroll.
    //
    // `idAnteriorExplicito` existe porque `navigate()` já sobrescreve
    // `currentParams` antes de chamar esta função — ler `currentParams.id`
    // aqui dentro sempre devolveria o id NOVO, não o antigo, e a
    // comparação nunca detectaria troca de cliente. Quando `renderRoute`
    // é chamada diretamente (fora de `navigate`, ex.: no boot inicial),
    // `idAnteriorExplicito` é `undefined` e cai no fallback de
    // `currentParams`, mantendo o comportamento original nesse caso.
    const novaRota = route.split('?')[0];
    const idAnterior = idAnteriorExplicito !== undefined ? idAnteriorExplicito : (currentParams && currentParams.id);
    const idNovo = params && params.id;
    const rotaMudou = novaRota !== currentRoute;
    const clienteMudou = novaRota === 'cliente' && idNovo !== idAnterior;

    currentRoute = novaRota;
    currentParams = params || currentParams;
    Utils.qsa('.nav-item[data-route]').forEach(item => {
      item.classList.toggle('active', item.dataset.route === currentRoute);
    });
    const content = Utils.qs('#content');
    if (rotaMudou || clienteMudou) content.scrollTop = 0;

    const renderers = {
      'meu-dia': () => Dashboard.renderMeuDia(content),
      'minha-carteira': () => Dashboard.renderMinhaCarteira(content),
      'dashboard': () => Dashboard.renderDashboard(content),
      'dashboard-executivo': () => Dashboard.renderDashboardExecutivo(content),
      'carteira': () => Clientes.renderCarteira(content),
      'agenda': () => Agenda.render(content),
      'visitas': () => Visitas.renderLista(content),
      'timeline': () => Timeline.renderGlobal(content),
      'planos': () => Planos.renderLista(content),
      'sacs': () => Sacs.renderLista(content),
      'riscos': () => Riscos.renderLista(content),
      'farol': () => Farol.render(content),
      'health-score': () => HealthUI.render(content),
      'insights': () => InsightsUI.render(content),
      'relatorios': () => Relatorios.render(content),
      'importar': () => Importador.render(content),
      'configuracoes': () => Configuracoes.render(content),
      'cliente': () => Clientes.renderPerfil(content, currentParams.id, currentParams.tab, currentParams.itemId),
    };

    const fn = renderers[currentRoute];
    if (fn) fn();
    else content.innerHTML = `<div class="empty-state"><i class="fa-solid fa-compass"></i><h4>Página não encontrada</h4></div>`;
    updateSidebarBadges();
  }

  /** `itemId` é opcional — quando informado, a Página do Cliente abre na
   * aba certa e destaca (rola + realce visual temporário) o registro
   * específico clicado na lista global, sem abrir nenhum modal. Nenhum
   * chamador existente precisa mudar: quem já chama `goToCliente(id,
   * tab)` sem o 3º argumento continua funcionando exatamente como antes. */
  function goToCliente(id, tab, itemId) {
    navigate('cliente', { id, tab: tab || 'resumo', itemId });
  }

  /* ---------- Tema ---------- */

  function applyTheme() {
    const saved = localStorage.getItem('cslyceum_theme') || 'light';
    document.documentElement.classList.toggle('dark', saved === 'dark');
    updateThemeLabel();
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('cslyceum_theme', isDark ? 'dark' : 'light');
    updateThemeLabel();
    // Re-render current route so charts pick up new colors
    renderRoute(currentRoute, currentParams);
  }

  function updateThemeLabel() {
    const isDark = document.documentElement.classList.contains('dark');
    const label = Utils.qs('#theme-toggle-label');
    const icon = Utils.qs('#nav-theme-toggle i');
    if (label) label.textContent = isDark ? 'Modo claro' : 'Modo escuro';
    if (icon) icon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  }

  /* ---------- Busca global ---------- */

  function onGlobalSearch(e) {
    const q = e.target.value.trim().toLowerCase();
    const resultsBox = Utils.qs('#global-search-results');
    if (!q) { resultsBox.innerHTML = ''; resultsBox.style.display='none'; return; }
    const matches = Storage.getClientes()
      .filter(c => c.cadastro.nome.toLowerCase().includes(q))
      .slice(0, 8);
    if (!matches.length) {
      resultsBox.innerHTML = `<div class="popover" style="position:absolute;top:46px;left:0;width:100%;">Nenhum cliente encontrado.</div>`;
      resultsBox.style.display = 'block';
      return;
    }
    resultsBox.innerHTML = `<div class="popover" style="position:absolute;top:46px;left:0;width:100%;">
      ${matches.map(c => {
        const snap = Storage.getUltimoSnapshot(c);
        const sinaisAtivos = RiscoService.listarAtivosPorCliente(c);
        const emojiRisco = sinaisAtivos.length ? { 'Crítica': '🔴', 'Alta': '🟠', 'Média': '🟡', 'Baixa': '⚪' }[RiscoService.gravidadeMaximaAtiva(c)] || '🚨' : '';
        return `<div class="list-item" style="cursor:pointer;border-radius:6px;" data-goto="${c.cadastro.id}">
          <div class="avatar sm">${Utils.initials(c.cadastro.nome)}</div>
          <div style="flex:1;min-width:0;">
            <div class="font-semibold text-sm truncate-1">${Utils.escapeHtml(c.cadastro.nome)} ${emojiRisco}</div>
            <div class="text-xs text-muted">${c.cadastro.gerenteContas || ''}</div>
          </div>
          ${snap ? Utils.farolBadge(snap.farol) : ''}
        </div>`;
      }).join('')}
    </div>`;
    resultsBox.style.display = 'block';
    Utils.qsa('[data-goto]', resultsBox).forEach(item => {
      item.addEventListener('click', () => {
        goToCliente(item.dataset.goto);
        resultsBox.innerHTML = ''; resultsBox.style.display = 'none';
        Utils.qs('#global-search').value = '';
      });
    });
  }

  document.addEventListener('click', (e) => {
    const box = Utils.qs('#global-search-results');
    if (box && !e.target.closest('.topbar-search')) { box.innerHTML=''; box.style.display='none'; }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      Utils.qs('#global-search')?.focus();
    }
  });

  return { init, navigate, goToCliente, renderRoute, ROUTES, updateSidebarBadges, APP_NAME, APP_SUBTITLE, APP_VERSION };
})();
