/* ==========================================================================
   timeline.js — Timeline estilo HubSpot (global e por cliente)
   ========================================================================== */

const Timeline = (() => {

  const ICONS = {
    visita: { icon: 'fa-person-walking-arrow-right', color: 'var(--primary)' },
    farol_mudou: { icon: 'fa-traffic-light', color: 'var(--amarelo)' },
    farol_piorou: { icon: 'fa-triangle-exclamation', color: 'var(--vermelho)' },
    farol_melhorou: { icon: 'fa-circle-check', color: 'var(--verde)' },
    plano_criado: { icon: 'fa-list-check', color: 'var(--primary)' },
    plano_concluido: { icon: 'fa-circle-check', color: 'var(--verde)' },
    sac_aberto: { icon: 'fa-headset', color: 'var(--vermelho)' },
    sac_encerrado: { icon: 'fa-circle-check', color: 'var(--verde)' },
    anotacao: { icon: 'fa-note-sticky', color: 'var(--text-muted)' },
    importacao: { icon: 'fa-file-import', color: 'var(--primary)' },
    cadastro: { icon: 'fa-pen', color: 'var(--text-muted)' },
    risco_identificado: { icon: 'fa-triangle-exclamation', color: 'var(--critico)' },
    risco_alterado: { icon: 'fa-pen', color: 'var(--amarelo)' },
    risco_resolvido: { icon: 'fa-circle-check', color: 'var(--verde)' },
    risco_encerrado: { icon: 'fa-circle-xmark', color: 'var(--text-muted)' },
    info_comercial_alterada: { icon: 'fa-circle-info', color: 'var(--primary)' },
    contrato_alterado: { icon: 'fa-file-contract', color: 'var(--primary)' },
    solucoes_alteradas: { icon: 'fa-cubes', color: 'var(--primary)' },
  };

  function eventosDoCliente(cliente) {
    let eventos = [];

    (cliente.visitas || []).forEach(v => eventos.push({
      tipo: 'visita', data: v.data, titulo: `Visita realizada${v.tipo ? ' — ' + v.tipo : ''}`,
      corpo: v.resumo || v.objetivo || '',
    }));

    (cliente.snapshots || []).forEach(s => eventos.push({
      tipo: s.farol === 'Vermelho' || s.farol === 'Crítico' ? 'farol_piorou' : 'farol_mudou',
      data: `${s.mes}-15`, titulo: `Farol ${Utils.monthLabel(s.mes)}: ${s.farol || '—'}`,
      corpo: s.descricaoCenario || '',
    }));

    (cliente.planos || []).forEach(p => {
      eventos.push({ tipo: 'plano_criado', data: p.criadoEm, titulo: `Plano de ação criado: ${p.titulo}`, corpo: p.descricao || '' });
      if (p.status === 'Concluído') eventos.push({ tipo: 'plano_concluido', data: p.criadoEm, titulo: `Plano concluído: ${p.titulo}`, corpo: '' });
    });

    (cliente.sacs || []).forEach(s => {
      eventos.push({ tipo: 'sac_aberto', data: s.dataAbertura || s.criadoEm, titulo: `SAC aberto: ${s.numero} — ${s.titulo}`, corpo: s.descricao || '' });
      if (s.status === 'Encerrado' || s.status === 'Resolvido') eventos.push({ tipo: 'sac_encerrado', data: s.criadoEm, titulo: `SAC resolvido: ${s.numero}`, corpo: '' });
    });

    (cliente.sinaisRisco || []).forEach(s => {
      eventos.push({
        tipo: 'risco_identificado', data: s.criadoEm,
        titulo: `Novo sinal de risco registrado: ${s.categoria}${s.tipo ? ' — ' + s.tipo : ''}`,
        corpo: s.descricao || '',
      });
      if (s.status === 'Resolvido') {
        eventos.push({ tipo: 'risco_resolvido', data: s.criadoEm, titulo: `Sinal de risco resolvido: ${s.categoria}`, corpo: s.observacoes || '' });
      } else if (s.status === 'Encerrado sem ação') {
        eventos.push({ tipo: 'risco_encerrado', data: s.criadoEm, titulo: `Sinal de risco encerrado sem ação: ${s.categoria}`, corpo: s.observacoes || '' });
      }
    });

    // Mudanças de gravidade/status/plano vinculado de sinais de risco já
    // registradas no histórico de auditoria do cliente (RiscoService.atualizar
    // grava essas entradas com prefixo "Sinal de risco").
    (cliente.historico || []).filter(h => h.campo && h.campo.startsWith('Sinal de risco')).forEach(h => {
      if (h.campo.includes('gravidade')) {
        eventos.push({ tipo: 'risco_alterado', data: h.data, titulo: `Gravidade do sinal de risco alterada: ${h.valorAnterior} → ${h.novoValor}`, corpo: '' });
      } else if (h.campo.includes('status')) {
        eventos.push({ tipo: 'risco_alterado', data: h.data, titulo: `Status do sinal de risco atualizado: ${h.valorAnterior} → ${h.novoValor}`, corpo: '' });
      } else if (h.campo.includes('plano de ação vinculado')) {
        eventos.push({ tipo: 'risco_alterado', data: h.data, titulo: 'Plano de ação vinculado a um sinal de risco', corpo: '' });
      }
    });

    (cliente.anotacoes || []).forEach(a => eventos.push({
      tipo: 'anotacao', data: a.data, titulo: `Anotação (${a.categoria})`, corpo: a.texto,
    }));

    (cliente.historico || []).filter(h => h.campo === 'Importação inicial').forEach(h => eventos.push({
      tipo: 'importacao', data: h.data, titulo: 'Cliente importado da planilha original', corpo: '',
    }));

    // Evolução da Página do Cliente (Sprint v0.8.0): ClienteService audita
    // automaticamente cada campo alterado (nomeOficial, sigla, cidade, uf,
    // modelo, licenciamento, servicosContratados, solucoesContratadas,
    // contrato) no histórico do cliente — não foi preciso alterar
    // ClienteService para isso, a auditoria campo a campo já existia.
    // Agrupamos por área para não gerar um evento de Timeline por campo
    // individual (ex: salvar o modal inteiro gera só 1 evento, não 4).
    const CAMPOS_INFO_GERAL = ['nomeOficial', 'sigla', 'cidade', 'uf', 'modelo', 'licenciamento'];
    const gruposPorMinuto = {};
    (cliente.historico || []).forEach(h => {
      let grupo = null;
      if (CAMPOS_INFO_GERAL.includes(h.campo)) grupo = 'info_comercial_alterada';
      else if (h.campo === 'contrato') grupo = 'contrato_alterado';
      else if (h.campo === 'servicosContratados' || h.campo === 'solucoesContratadas') grupo = 'solucoes_alteradas';
      if (!grupo) return;
      // Agrupa por minuto: os campos de um mesmo salvamento de modal têm o
      // mesmo timestamp de auditoria (mesma chamada a updateCadastro), então
      // agrupar por minuto é suficiente para não duplicar o evento.
      const chave = `${grupo}::${h.data.slice(0, 16)}`;
      if (!gruposPorMinuto[chave]) gruposPorMinuto[chave] = { tipo: grupo, data: h.data, campos: [] };
      gruposPorMinuto[chave].campos.push(h.campo);
    });
    const LABELS_EVENTO = {
      info_comercial_alterada: 'Informações gerais/modelo atualizadas',
      contrato_alterado: 'Dados de contrato atualizados',
      solucoes_alteradas: 'Serviços ou soluções contratadas atualizados',
    };
    Object.values(gruposPorMinuto).forEach(g => eventos.push({
      tipo: g.tipo, data: g.data, titulo: LABELS_EVENTO[g.tipo], corpo: '',
    }));

    eventos = eventos.filter(e => e.data).sort((a, b) => new Date(b.data) - new Date(a.data));
    return eventos;
  }

  function renderCliente(container, cliente) {
    const eventos = eventosDoCliente(cliente);
    if (!eventos.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-timeline"></i><h4>Nenhum evento na timeline</h4><p>Visitas, SACs, planos e anotações aparecerão aqui automaticamente.</p></div>`;
      return;
    }
    container.innerHTML = `<div class="card"><div class="timeline">${eventos.map(eventoHtml).join('')}</div></div>`;
  }

  function eventoHtml(e) {
    const conf = ICONS[e.tipo] || ICONS.anotacao;
    return `<div class="timeline-item">
      <div class="timeline-dot" style="background:${conf.color}"><i class="fa-solid ${conf.icon}" style="font-size:9px"></i></div>
      <div class="timeline-date">${Utils.formatDate(e.data)}</div>
      <div class="timeline-title">${Utils.escapeHtml(e.titulo)}</div>
      ${e.corpo ? `<div class="timeline-body">${Utils.escapeHtml(Utils.truncate(e.corpo, 240))}</div>` : ''}
    </div>`;
  }

  function renderGlobal(root) {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    let eventos = [];
    clientes.forEach(c => {
      eventosDoCliente(c).forEach(e => eventos.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome }, e)));
    });
    eventos.sort((a, b) => new Date(b.data) - new Date(a.data));
    eventos = eventos.slice(0, 150);

    root.innerHTML = `
      <div class="page-header">
        <div><h1>Timeline</h1><div class="page-subtitle">Eventos recentes de toda a carteira</div></div>
      </div>
      <div class="card">
        <div class="timeline">
          ${eventos.map(e => {
            const conf = ICONS[e.tipo] || ICONS.anotacao;
            return `<div class="timeline-item" style="cursor:pointer" data-goto="${e.clienteId}">
              <div class="timeline-dot" style="background:${conf.color}"><i class="fa-solid ${conf.icon}" style="font-size:9px"></i></div>
              <div class="timeline-date">${Utils.formatDate(e.data)} · <strong>${Utils.escapeHtml(e.clienteNome)}</strong></div>
              <div class="timeline-title">${Utils.escapeHtml(e.titulo)}</div>
              ${e.corpo ? `<div class="timeline-body">${Utils.escapeHtml(Utils.truncate(e.corpo, 200))}</div>` : ''}
            </div>`;
          }).join('')}
        </div>
      </div>
    `;
    Utils.qsa('[data-goto]', root).forEach(el => el.addEventListener('click', () => App.goToCliente(el.dataset.goto, 'timeline')));
  }

  return { renderCliente, renderGlobal, eventosDoCliente };
})();
