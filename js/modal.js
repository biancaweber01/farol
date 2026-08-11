/* ==========================================================================
   modal.js — Utilitário genérico de modal (usado por todos os módulos)
   ========================================================================== */

const Modal = (() => {

  // Token da instância de modal atualmente aberta. Cada open() gera um token novo;
  // close() só tem efeito se o token informado (ou nenhum) ainda for o vigente.
  // Isso evita que um modal aberto DENTRO do onConfirm de outro modal seja apagado
  // pelo close() que roda em seguida no handler do modal externo (bug de "modal
  // dentro de modal" que quebrava os fluxos "Novo(a) a partir da lista global").
  let currentToken = null;

  function open({ title, body, confirmLabel = 'Salvar', cancelLabel = 'Cancelar', onConfirm, wide = false, hideFooter = false }) {
    const token = Symbol('modal');
    currentToken = token;
    const root = Utils.qs('#modal-root');
    root.innerHTML = '';
    const overlay = Utils.el(`
      <div class="modal-overlay">
        <div class="modal-box ${wide ? 'wide' : ''}">
          <div class="modal-header">
            <h3>${Utils.escapeHtml(title)}</h3>
            <button class="icon-btn" id="modal-close-x"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="modal-body">${body}</div>
          ${hideFooter ? '' : `<div class="modal-footer">
            <button class="btn btn-secondary" id="modal-cancel">${cancelLabel}</button>
            <button class="btn btn-primary" id="modal-confirm">${confirmLabel}</button>
          </div>`}
        </div>
      </div>
    `);
    root.appendChild(overlay);
    Utils.qs('#modal-close-x', overlay).addEventListener('click', () => close(token));
    Utils.qs('#modal-cancel', overlay)?.addEventListener('click', () => close(token));
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(token); });
    Utils.qs('#modal-confirm', overlay)?.addEventListener('click', () => {
      const result = onConfirm ? onConfirm() : true;
      if (result !== false) close(token);
    });
    document.addEventListener('keydown', escHandler);
    return overlay;
  }

  function escHandler(e) { if (e.key === 'Escape') close(currentToken); }

  function close(token) {
    // Se um token foi informado e já não é mais o vigente, significa que um novo
    // modal foi aberto nesse meio-tempo (ex: dentro do onConfirm) — não fecha por
    // cima dele. Sem token (chamada externa genérica) fecha sempre.
    if (token !== undefined && token !== currentToken) return;
    currentToken = null;
    document.removeEventListener('keydown', escHandler);
    const root = Utils.qs('#modal-root');
    if (root) root.innerHTML = '';
  }

  function confirmDialog(message, onYes) {
    open({
      title: 'Confirmar ação',
      body: `<p class="text-sm">${Utils.escapeHtml(message)}</p>`,
      confirmLabel: 'Confirmar',
      onConfirm: () => { onYes(); return true; }
    });
  }

  return { open, close, confirmDialog };
})();
