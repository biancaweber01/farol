/* ==========================================================================
   configuracoes.js — Configurações do sistema
   ========================================================================== */

const Configuracoes = (() => {

  const LABELS_PESO = {
    financeiro: 'Valor Financeiro', influencia: 'Influência Estratégica', sacs: 'SACs',
    visita: 'Última Visita', contato: 'Último Contato', proximaAcao: 'Próxima Ação',
    farol: 'Farol / Tendência', planoAcao: 'Plano de Ação',
  };

  function render(root) {
    const config = Storage.getConfig();

    root.innerHTML = `
      <div class="page-header"><div><h1>Configurações</h1><div class="page-subtitle">Personalize o comportamento do sistema</div></div></div>

      <div class="tabs" id="config-tabs">
        <button class="tab-btn active" data-tab="health">Pesos do Health Score</button>
        <button class="tab-btn" data-tab="dominios">Categorias e Domínios</button>
        <button class="tab-btn" data-tab="catalogo">Catálogo de Soluções</button>
        <button class="tab-btn" data-tab="aliases">Aliases de Clientes</button>
        <button class="tab-btn" data-tab="usuario">Usuário</button>
        <button class="tab-btn" data-tab="dados">Dados e Backup</button>
        <button class="tab-btn" data-tab="sobre">Sobre</button>
      </div>
      <div id="config-content"></div>
    `;

    function draw(tab) {
      Utils.qsa('.tab-btn', root).forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
      const el = Utils.qs('#config-content');
      if (tab === 'health') drawHealth(el, config);
      else if (tab === 'dominios') drawDominios(el, config);
      else if (tab === 'catalogo') drawCatalogoSolucoes(el);
      else if (tab === 'aliases') drawAliases(el);
      else if (tab === 'usuario') drawUsuario(el, config);
      else if (tab === 'dados') drawDados(el);
      else if (tab === 'sobre') drawSobre(el);
    }
    Utils.qsa('.tab-btn', root).forEach(b => b.addEventListener('click', () => draw(b.dataset.tab)));
    draw('health');
  }

  function drawHealth(el, config) {
    const pesos = config.pesosHealthScore;
    const soma = Object.values(pesos).reduce((a,b)=>a+b,0);
    el.innerHTML = `
      <div class="card">
        <div class="card-title mb-1">Pesos do Health Score</div>
        <div class="text-sm text-muted mb-4">Ajuste a importância de cada componente. O sistema normaliza automaticamente pela soma total (atual: <strong id="soma-pesos">${soma}</strong>).</div>
        ${Object.keys(pesos).map(k => `
          <div class="form-group">
            <div class="flex justify-between mb-1"><label class="form-label" style="margin:0">${LABELS_PESO[k]}</label><span class="text-sm font-semibold" id="peso-val-${k}">${pesos[k]}%</span></div>
            <input type="range" min="0" max="30" value="${pesos[k]}" data-peso="${k}" style="width:100%">
          </div>
        `).join('')}
        <button class="btn btn-primary mt-2" id="btn-salvar-pesos">Salvar pesos</button>
        <button class="btn btn-ghost mt-2" id="btn-resetar-pesos">Restaurar padrão</button>
      </div>
    `;
    Utils.qsa('input[data-peso]', el).forEach(input => input.addEventListener('input', () => {
      Utils.qs(`#peso-val-${input.dataset.peso}`).textContent = input.value + '%';
      const soma2 = Utils.qsa('input[data-peso]', el).reduce((a, i) => a + parseInt(i.value), 0);
      Utils.qs('#soma-pesos').textContent = soma2;
    }));
    Utils.qs('#btn-salvar-pesos').addEventListener('click', () => {
      const novosPesos = {};
      Utils.qsa('input[data-peso]', el).forEach(input => novosPesos[input.dataset.peso] = parseInt(input.value));
      Storage.updateConfig({ pesosHealthScore: novosPesos });
      Utils.toast('Pesos do Health Score atualizados', 'success');
    });
    Utils.qs('#btn-resetar-pesos').addEventListener('click', () => {
      Storage.updateConfig({ pesosHealthScore: JSON.parse(JSON.stringify(Storage.DEFAULT_CONFIG.pesosHealthScore)) });
      drawHealth(el, Storage.getConfig());
      Utils.toast('Pesos restaurados ao padrão', 'info');
    });
  }

  function drawDominios(el, config) {
    el.innerHTML = `
      <div class="grid-2">
        ${listaEditavel('Farois', 'farois', config.farois)}
        ${listaEditavel('Riscos de Churn', 'riscos', config.riscos)}
        ${listaEditavel('Segmentos', 'segmentos', config.segmentos)}
        ${listaEditavel('Modelos de Atendimento', 'modelosAtendimento', config.modelosAtendimento)}
        ${listaEditavel('Categorias de Motivo', 'categoriasMotivo', config.categoriasMotivo)}
        ${listaEditavel('Áreas Responsáveis (Plano de Ação)', 'categoriasArea', config.categoriasArea)}
        ${listaEditavel('Categorias de Anotação', 'categoriasAnotacao', config.categoriasAnotacao)}
      </div>
    `;
    Utils.qsa('[data-add-item]', el).forEach(btn => btn.addEventListener('click', () => {
      const key = btn.dataset.addItem;
      const input = Utils.qs(`[data-input-item="${key}"]`, el);
      const val = input.value.trim();
      if (!val) return;
      const list = [...Storage.getConfig()[key], val];
      Storage.updateConfig({ [key]: list });
      drawDominios(el, Storage.getConfig());
    }));
    Utils.qsa('[data-rem-item]', el).forEach(btn => btn.addEventListener('click', () => {
      const [key, idx] = btn.dataset.remItem.split('|');
      const list = Storage.getConfig()[key].filter((_, i) => i !== parseInt(idx));
      Storage.updateConfig({ [key]: list });
      drawDominios(el, Storage.getConfig());
    }));
  }

  function listaEditavel(label, key, values) {
    return `<div class="card">
      <div class="card-title mb-2">${label}</div>
      <div class="chip-list mb-3">
        ${values.map((v, i) => `<span class="badge badge-outline">${Utils.escapeHtml(key === 'segmentos' ? Utils.segmentoLabel(v) : v)} <i class="fa-solid fa-xmark" style="cursor:pointer;margin-left:4px" data-rem-item="${key}|${i}"></i></span>`).join('')}
      </div>
      <div class="flex gap-2">
        <input class="form-input" data-input-item="${key}" placeholder="Novo item...">
        <button class="btn btn-secondary btn-sm" data-add-item="${key}">Adicionar</button>
      </div>
    </div>`;
  }

  function drawCatalogoSolucoes(el) {
    const catalogo = SolucaoService.listarCatalogo();
    const config = Storage.getConfig();

    el.innerHTML = `
      <div class="card mb-4">
        <div class="card-title mb-1">O que é o Catálogo de Soluções?</div>
        <div class="text-sm text-muted mb-3">
          Cadastre aqui os serviços e soluções que os clientes podem contratar (ex: Sustentação, Banco de Horas, um novo Plugin).
          Toda solução cadastrada fica disponível automaticamente na Página do Cliente, em "Gerenciar soluções", para qualquer cliente — sem precisar alterar nenhum código.
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Nome da solução</label><input class="form-input" id="cat-sol-nome" placeholder="Ex: Portal do Aluno"></div>
          <div class="form-group">
            <label class="form-label">Categoria</label>
            <select class="form-select" id="cat-sol-categoria">${config.categoriasSolucao.map(c => `<option value="${Utils.escapeHtml(c)}">${Utils.escapeHtml(c)}</option>`).join('')}</select>
          </div>
        </div>
        <button class="btn btn-primary btn-sm" id="btn-add-solucao"><i class="fa-solid fa-plus"></i> Cadastrar solução</button>
      </div>

      <div class="card">
        <div class="card-title mb-2">Soluções cadastradas (${catalogo.length})</div>
        ${catalogo.length ? `
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Nome</th><th>Categoria</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${catalogo.map(s => `<tr>
                <td class="font-semibold">${Utils.escapeHtml(s.nome)}</td>
                <td><span class="badge badge-outline">${Utils.escapeHtml(s.categoria)}</span></td>
                <td>${s.ativa ? '<span class="badge" style="background:#DCFCE7;color:#166534;">Ativa</span>' : '<span class="badge" style="background:#F1F5F9;color:#475569;">Inativa</span>'}</td>
                <td>
                  <button class="btn btn-secondary btn-sm" data-toggle-solucao="${s.id}">${s.ativa ? 'Desativar' : 'Ativar'}</button>
                  <button class="icon-btn btn-sm" data-del-solucao="${s.id}" style="width:26px;height:26px;"><i class="fa-solid fa-trash text-xs"></i></button>
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>
        ` : `<div class="empty-state"><i class="fa-solid fa-cubes"></i><h4>Nenhuma solução cadastrada</h4><p>Cadastre serviços e soluções acima para que fiquem disponíveis na Página do Cliente.</p></div>`}
      </div>
    `;

    Utils.qs('#btn-add-solucao').addEventListener('click', () => {
      const nome = Utils.qs('#cat-sol-nome').value.trim();
      const categoria = Utils.qs('#cat-sol-categoria').value;
      const resultado = SolucaoService.criar({ nome, categoria });
      if (!resultado.sucesso) return Utils.toast(resultado.erros[0], 'warning');
      Utils.toast('Solução cadastrada com sucesso', 'success');
      drawCatalogoSolucoes(el);
    });

    Utils.qsa('[data-toggle-solucao]', el).forEach(btn => btn.addEventListener('click', () => {
      const solucao = SolucaoService.obterPorId(btn.dataset.toggleSolucao);
      if (solucao.ativa) SolucaoService.desativar(solucao.id);
      else SolucaoService.ativar(solucao.id);
      drawCatalogoSolucoes(el);
    }));

    Utils.qsa('[data-del-solucao]', el).forEach(btn => btn.addEventListener('click', () => {
      Modal.confirmDialog('Remover esta solução do catálogo? Clientes que já a possuem contratada mantêm o registro, mas ela deixará de aparecer para novos vínculos.', () => {
        SolucaoService.remover(btn.dataset.delSolucao);
        drawCatalogoSolucoes(el);
      });
    }));
  }

  function drawAliases(el) {
    const aliases = AliasService.listar();
    const clientesAtivos = ClienteService.listarAtivos().sort((a, b) => a.cadastro.nome.localeCompare(b.cadastro.nome));

    el.innerHTML = `
      <div class="card mb-4">
        <div class="card-title mb-1">O que são aliases?</div>
        <div class="text-sm text-muted mb-3">
          Um alias vincula um nome como ele aparece numa fonte externa (por exemplo, uma planilha diferente) ao cliente correspondente já cadastrado no sistema.
          Isso evita que a mesma dúvida ("CPV é o mesmo cliente que CPV Educacional?") precise ser resolvida de novo em toda importação futura.
          Aliases também são criados automaticamente quando você resolve um conflito durante uma importação.
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Nome como aparece na fonte externa</label><input class="form-input" id="alias-nome-origem" placeholder="Ex: FURB"></div>
          <div class="form-group">
            <label class="form-label">Cliente correspondente</label>
            <select class="form-select" id="alias-cliente-destino">
              <option value="">Selecione...</option>
              ${clientesAtivos.map(c => `<option value="${c.cadastro.id}">${Utils.escapeHtml(c.cadastro.nome)}</option>`).join('')}
            </select>
          </div>
        </div>
        <button class="btn btn-primary btn-sm" id="btn-add-alias"><i class="fa-solid fa-plus"></i> Registrar alias</button>
      </div>

      <div class="card">
        <div class="card-title mb-2">Aliases registrados (${aliases.length})</div>
        ${aliases.length ? `
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Nome de origem</th><th>Cliente</th><th>Criado em</th><th></th></tr></thead>
            <tbody>
              ${aliases.slice().reverse().map(a => {
                const cliente = ClienteService.obterPorId(a.clienteId);
                return `<tr>
                  <td class="font-semibold">${Utils.escapeHtml(a.nomeOrigem)}</td>
                  <td>${cliente ? Utils.escapeHtml(cliente.cadastro.nome) : '<span class="cell-muted">Cliente removido</span>'}</td>
                  <td class="text-sm">${Utils.formatDate(a.criadoEm)}</td>
                  <td><button class="icon-btn btn-sm" data-del-alias="${a.id}" style="width:26px;height:26px;"><i class="fa-solid fa-trash text-xs"></i></button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>
        ` : `<div class="empty-state"><i class="fa-solid fa-link"></i><h4>Nenhum alias registrado</h4><p>Aliases aparecem aqui conforme você os cria manualmente ou resolve conflitos durante importações.</p></div>`}
      </div>
    `;

    Utils.qs('#btn-add-alias').addEventListener('click', () => {
      const nomeOrigem = Utils.qs('#alias-nome-origem').value.trim();
      const clienteId = Utils.qs('#alias-cliente-destino').value;
      if (!nomeOrigem) return Utils.toast('Informe o nome como ele aparece na fonte externa', 'warning');
      if (!clienteId) return Utils.toast('Selecione o cliente correspondente', 'warning');
      AliasService.registrar(nomeOrigem, clienteId);
      Utils.toast('Alias registrado com sucesso', 'success');
      drawAliases(el);
    });

    Utils.qsa('[data-del-alias]', el).forEach(btn => btn.addEventListener('click', () => {
      Modal.confirmDialog('Remover este alias? Futuras importações com este nome poderão gerar um conflito para revisão novamente.', () => {
        AliasService.remover(btn.dataset.delAlias);
        drawAliases(el);
      });
    }));
  }

  function drawUsuario(el, config) {
    el.innerHTML = `
      <div class="card" style="max-width:420px">
        <div class="card-title mb-3">Usuário atual</div>
        <div class="form-group"><label class="form-label">Nome exibido</label><input class="form-input" id="cfg-usuario" value="${Utils.escapeHtml(config.usuarioAtual)}"></div>
        <button class="btn btn-primary" id="btn-salvar-usuario">Salvar</button>
      </div>
    `;
    Utils.qs('#btn-salvar-usuario').addEventListener('click', () => {
      Storage.updateConfig({ usuarioAtual: Utils.qs('#cfg-usuario').value.trim() || 'Usuário' });
      Utils.toast('Usuário atualizado', 'success');
      App.renderRoute('configuracoes');
    });
  }

  function drawDados(el) {
    el.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-title mb-2">Backup dos dados</div>
          <div class="text-sm text-muted mb-3">Exporte um backup completo (JSON) de toda a base — cadastros, snapshots, visitas, SACs, planos e histórico.</div>
          <button class="btn btn-secondary" id="btn-export-backup"><i class="fa-solid fa-download"></i> Exportar backup</button>
        </div>
        <div class="card">
          <div class="card-title mb-2">Restaurar backup</div>
          <div class="text-sm text-muted mb-3">Importa um arquivo de backup JSON gerado anteriormente, substituindo os dados atuais.</div>
          <div class="file-input-wrap mb-2">
            <input type="file" accept=".json" id="input-restaurar-backup" class="file-input-native">
            <button type="button" class="btn btn-secondary" id="btn-escolher-backup"><i class="fa-solid fa-paperclip"></i> Escolher arquivo</button>
            <span class="text-sm text-muted" id="backup-file-name">Nenhum arquivo selecionado</span>
          </div>
          <button class="btn btn-secondary" id="btn-restaurar-backup"><i class="fa-solid fa-upload"></i> Restaurar</button>
        </div>
      </div>
      <div class="card mt-4" style="border-color:#FECACA">
        <div class="card-title mb-2" style="color:var(--vermelho)">Zona de risco</div>
        <div class="text-sm text-muted mb-3">Restaura o sistema para os dados originais da planilha importada, apagando todas as alterações feitas.</div>
        <button class="btn btn-danger" id="btn-reset-seed"><i class="fa-solid fa-triangle-exclamation"></i> Restaurar dados originais da planilha</button>
      </div>
    `;
    Utils.qs('#btn-export-backup').addEventListener('click', () => {
      const json = Storage.exportBackup();
      Utils.downloadBlob(new Blob([json], { type: 'application/json' }), `backup_farol_${Storage.todayISO()}.json`);
      Utils.toast('Backup exportado', 'success');
    });
    Utils.qs('#btn-escolher-backup').addEventListener('click', () => Utils.qs('#input-restaurar-backup').click());
    Utils.qs('#input-restaurar-backup').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) Utils.qs('#backup-file-name').textContent = file.name;
    });
    Utils.qs('#btn-restaurar-backup').addEventListener('click', () => {
      const file = Utils.qs('#input-restaurar-backup').files[0];
      if (!file) return Utils.toast('Selecione um arquivo de backup', 'warning');
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          Storage.importBackup(ev.target.result);
          Utils.toast('Backup restaurado com sucesso', 'success');
          App.navigate('dashboard');
        } catch (e) {
          Utils.toast('Arquivo de backup inválido', 'error');
        }
      };
      reader.readAsText(file);
    });
    Utils.qs('#btn-reset-seed').addEventListener('click', () => {
      Modal.confirmDialog('Isso vai apagar TODAS as alterações feitas e restaurar os dados originais da planilha. Deseja continuar?', () => {
        Storage.resetToSeed();
        Utils.toast('Dados restaurados para a versão original', 'success');
        App.navigate('dashboard');
      });
    });
  }

  function drawSobre(el) {
    const totalClientes = Storage.getClientes().filter(c => c.cadastro.ativo).length;
    el.innerHTML = `
      <div class="card" style="max-width:560px">
        <div class="flex items-center gap-3 mb-4">
          <div class="logo-mark" style="width:48px;height:48px;border-radius:12px;font-size:20px;">
            <i class="fa-solid fa-signal"></i>
          </div>
          <div>
            <div style="font-size:20px;font-weight:700;">${App.APP_NAME}</div>
            <div class="text-sm text-muted">${App.APP_SUBTITLE}</div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="flex justify-between text-sm mb-2"><span class="text-muted">Versão</span><span class="font-semibold">${App.APP_VERSION}</span></div>
        <div class="flex justify-between text-sm mb-2"><span class="text-muted">Clientes na base</span><span class="font-semibold">${totalClientes}</span></div>
        <div class="flex justify-between text-sm mb-2"><span class="text-muted">Modo de operação</span><span class="font-semibold">100% local (sem servidor)</span></div>
        <div class="divider"></div>
        <div class="text-sm text-muted" style="line-height:1.6">
          Farol é a central de gestão de Customer Success desenvolvida para acompanhar a saúde da carteira, antecipar riscos de churn e organizar o dia a dia da operação de CS — visitas, SACs, planos de ação e muito mais, tudo em um só lugar.
        </div>
      </div>
    `;
  }

  return { render };
})();
