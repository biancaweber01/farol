/* ==========================================================================
   utils.js — Funções utilitárias compartilhadas por todo o sistema
   ========================================================================== */

const Utils = (() => {

  /* ---------- Formatação ---------- */

  function formatCurrency(value) {
    if (value === null || value === undefined || isNaN(value)) return 'R$ 0,00';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }

  function formatCurrencyCompact(value) {
    if (value === null || value === undefined || isNaN(value)) return 'R$ 0';
    const abs = Math.abs(value);
    if (abs >= 1_000_000) return 'R$ ' + (value / 1_000_000).toFixed(1).replace('.', ',') + 'M';
    if (abs >= 1_000) return 'R$ ' + (value / 1_000).toFixed(0) + 'K';
    return formatCurrency(value);
  }

  function formatNumber(value, decimals = 0) {
    if (value === null || value === undefined || isNaN(value)) return '0';
    return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(value);
  }

  function formatPercent(value, decimals = 0) {
    if (value === null || value === undefined || isNaN(value)) return '0%';
    return value.toFixed(decimals).replace('.', ',') + '%';
  }

  function formatDate(dateStr, opts = {}) {
    if (!dateStr) return '—';
    const d = (dateStr instanceof Date) ? dateStr : new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    const { withTime = false, monthYear = false, weekday = false } = opts;
    if (monthYear) {
      return d.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '');
    }
    let base = d.toLocaleDateString('pt-BR');
    if (weekday) {
      const wd = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
      base = `${wd}, ${base}`;
    }
    if (withTime) {
      base += ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    return base;
  }

  function formatDateISO(date) {
    const d = (date instanceof Date) ? date : new Date(date);
    return d.toISOString().slice(0, 10);
  }

  function monthLabel(mesKey) {
    // "2026-08" -> "Ago/2026"
    if (!mesKey) return '—';
    const [y, m] = mesKey.split('-');
    const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    return `${meses[parseInt(m, 10) - 1]}/${y}`;
  }

  function daysBetween(dateA, dateB = new Date()) {
    if (!dateA) return null;
    const a = (dateA instanceof Date) ? dateA : new Date(dateA);
    const b = (dateB instanceof Date) ? dateB : new Date(dateB);
    if (isNaN(a.getTime())) return null;
    const ms = b.setHours(0,0,0,0) - a.setHours(0,0,0,0);
    return Math.round(ms / 86400000);
  }

  function addDays(date, days) {
    const d = (date instanceof Date) ? new Date(date) : new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  function timeAgo(dateStr) {
    const days = daysBetween(dateStr);
    if (days === null) return 'nunca';
    if (days === 0) return 'hoje';
    if (days === 1) return 'ontem';
    if (days < 30) return `há ${days} dias`;
    if (days < 60) return 'há 1 mês';
    if (days < 365) return `há ${Math.floor(days / 30)} meses`;
    return `há ${Math.floor(days / 365)} ano(s)`;
  }

  /* ---------- IDs ---------- */

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  /* ---------- Texto ---------- */

  function slugify(str) {
    return str
      .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
  }

  function normalizarNome(str) {
    // Usado pelo matching de clientes na importação (MatchingService).
    // Remove acentos, pontuação e espaços duplicados, e uniformiza caixa —
    // "Beneficência Portuguesa" e "BENEFICENCIA  Portuguesa." normalizam
    // para a mesma string ("beneficencia portuguesa"), mas nomes truncados
    // como "CPV" vs "CPV Educacional" continuam diferentes aqui de
    // propósito (isso é resolvido por fuzzy matching, não por normalização).
    if (!str) return '';
    return str
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove acentos
      .replace(/[.,;:!?'"()\[\]{}]/g, '')                // remove pontuação comum
      .replace(/\s+/g, ' ')                              // colapsa espaços
      .trim()
      .toLowerCase();
  }

  function initials(name) {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function truncate(str, max = 100) {
    if (!str) return '';
    if (str.length <= max) return str;
    return str.slice(0, max).trim() + '…';
  }

  /** Remove duplicatas de um array, preservando a ordem de primeira ocorrência. */
  function uniq(arr) {
    return [...new Set(arr)];
  }

  /** Lê o valor computado de uma variável CSS (ex: '--primary') do
   * elemento raiz. Usado para eliminar cores hardcoded em gráficos
   * Chart.js, que não leem `var(--x)` diretamente — a cor precisa ser
   * resolvida em JS no momento de montar o gráfico. Funciona
   * automaticamente nos dois temas (claro/escuro), porque lê o valor já
   * resolvido pelo navegador para o elemento atual, sem precisar de `if`
   * de tema em cada gráfico. */
  function cssVar(nome) {
    return getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
  }

  /** Rola a tela até um elemento (por id) e aplica um destaque visual
   * temporário, discreto — usado pela navegação "clicar num registro na
   * lista global → abrir a aba certa do cliente → destacar o registro
   * clicado", nos 4 módulos de Operação (Plano de Ação, Visitas, SACs,
   * Sinais de Risco). Não abre modal, não entra em modo de edição — só
   * ajuda o olho a achar o card já renderizado na lista.
   *
   * Reaproveita a classe `.destaque-temporario` (ver css/style.css, usa
   * `var(--primary-bg)`, já existente no design system) — nenhuma cor ou
   * identidade visual nova foi criada para isso. Chamada uma vez, para
   * qualquer um dos 4 módulos, em vez de 4 implementações separadas. */
  function destacarElemento(id, duracaoMs = 2200) {
    const el = document.getElementById(id);
    if (!el) return; // item pode ter sido removido entre o clique na lista e a navegação — não quebra, apenas não destaca
    // `behavior: 'auto'` (instantâneo), não 'smooth': o reset síncrono de
    // scroll que acontece em renderRoute (content.scrollTop = 0) roda
    // imediatamente antes desta chamada, no mesmo ciclo de renderização —
    // uma animação suave concorrendo com esse reset é sensível a timing e
    // podia, em alguns casos, terminar revertida. Scroll instantâneo
    // elimina essa janela, sem prejudicar a experiência (o destaque visual
    // continua suave via `transition` no CSS).
    el.scrollIntoView({ behavior: 'auto', block: 'center' });
    el.classList.add('destaque-temporario');
    setTimeout(() => el.classList.remove('destaque-temporario'), duracaoMs);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /* ---------- DOM ---------- */

  function el(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    return tpl.content.firstElementChild;
  }

  function qs(sel, root = document) { return root.querySelector(sel); }
  function qsa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

  function debounce(fn, wait = 250) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  /* ---------- Farol / Cores de domínio ---------- */

  const FAROL_COLORS = {
    'Verde':    { bg: '#DCFCE7', text: '#166534', dot: '#16A34A', bar: '#16A34A' },
    'Amarelo':  { bg: '#FEF9C3', text: '#854D0E', dot: '#EAB308', bar: '#EAB308' },
    'Vermelho': { bg: '#FEE2E2', text: '#991B1B', dot: '#DC2626', bar: '#DC2626' },
    'Crítico':  { bg: '#450A0A', text: '#FCA5A5', dot: '#7F1D1D', bar: '#7F1D1D' },
  };

  const RISCO_COLORS = {
    'Baixo':    { bg: '#DCFCE7', text: '#166534' },
    'Moderado': { bg: '#FEF9C3', text: '#854D0E' },
    'Alto':     { bg: '#FFEDD5', text: '#9A3412' },
    'Crítico':  { bg: '#FEE2E2', text: '#991B1B' },
  };

  const SEGMENTO_COLORS = {
    'Estratégico': { bg: '#DBEAFE', text: '#1E40AF' },
    'Revelante':   { bg: '#E0E7FF', text: '#3730A3' },
    'Operacional': { bg: '#F1F5F9', text: '#475569' },
  };

  // Tradução de exibição apenas: o dado real permanece "Revelante" (grafia
  // original da planilha-fonte) em todo o modelo — comparações lógicas,
  // filtros e persistência continuam usando o valor real. Só o texto
  // mostrado na tela é traduzido, para não expor um aparente erro de
  // digitação numa demonstração do produto.
  const SEGMENTO_LABELS = {
    'Revelante': 'Relevante',
  };

  function segmentoLabel(seg) {
    return SEGMENTO_LABELS[seg] || seg;
  }

  function farolBadge(farol) {
    const c = FAROL_COLORS[farol] || FAROL_COLORS['Verde'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}"><span class="badge-dot" style="background:${c.dot}"></span>${escapeHtml(farol || '—')}</span>`;
  }

  function riscoBadge(risco) {
    const c = RISCO_COLORS[risco] || RISCO_COLORS['Baixo'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}">${escapeHtml(risco || '—')}</span>`;
  }

  function segmentoBadge(seg) {
    const c = SEGMENTO_COLORS[seg] || SEGMENTO_COLORS['Operacional'];
    return `<span class="badge" style="background:${c.bg};color:${c.text}">${escapeHtml(segmentoLabel(seg) || '—')}</span>`;
  }

  function healthColor(score) {
    if (score >= 76) return '#16A34A';
    if (score >= 51) return '#84CC16';
    if (score >= 26) return '#EAB308';
    return '#DC2626';
  }

  function healthLabel(score) {
    if (score >= 76) return 'Saudável';
    if (score >= 51) return 'Atenção';
    if (score >= 26) return 'Risco';
    return 'Crítico';
  }

  /* ---------- Toast ---------- */

  function toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const icons = { info: 'fa-circle-info', success: 'fa-circle-check', warning: 'fa-triangle-exclamation', error: 'fa-circle-xmark' };
    const node = el(`
      <div class="toast toast-${type}">
        <i class="fa-solid ${icons[type] || icons.info}"></i>
        <span>${escapeHtml(message)}</span>
      </div>
    `);
    container.appendChild(node);
    requestAnimationFrame(() => node.classList.add('toast-show'));
    setTimeout(() => {
      node.classList.remove('toast-show');
      setTimeout(() => node.remove(), 200);
    }, 3200);
  }

  /* ---------- Export CSV ---------- */

  function downloadCSV(rows, filename = 'export.csv') {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csvLines = [headers.join(';')];
    rows.forEach(row => {
      const line = headers.map(h => {
        let v = row[h] === null || row[h] === undefined ? '' : String(row[h]);
        v = v.replace(/"/g, '""');
        if (v.includes(';') || v.includes('\n') || v.includes('"')) v = `"${v}"`;
        return v;
      }).join(';');
      csvLines.push(line);
    });
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, filename);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  return {
    formatCurrency, formatCurrencyCompact, formatNumber, formatPercent,
    formatDate, formatDateISO, monthLabel, daysBetween, addDays, timeAgo,
    uid, slugify, normalizarNome, initials, truncate, escapeHtml, uniq, cssVar, destacarElemento,
    el, qs, qsa, debounce,
    FAROL_COLORS, RISCO_COLORS, SEGMENTO_COLORS,
    farolBadge, riscoBadge, segmentoBadge, segmentoLabel, healthColor, healthLabel,
    toast, downloadCSV, downloadBlob,
  };
})();
