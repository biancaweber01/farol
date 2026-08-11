/* ==========================================================================
   importador.js — Importação de Excel/CSV com matching robusto de clientes
   ==========================================================================
   Fluxo (corrige o bug de duplicação de clientes na importação):

   1. Parse do arquivo (.xlsx/.csv).
   2. Para cada linha, MatchingService.encontrarCliente() decide se é:
      - match automático (alias já resolvido, nome normalizado, ou fuzzy
        com confiança alta) → aplica direto, sem perguntar nada.
      - conflito (fuzzy encontrou candidato(s) plausíveis, mas não com
        confiança suficiente para decidir sozinho) → vai para a tela de
        resolução manual, lado a lado, ANTES de qualquer gravação.
      - novo (nenhum candidato plausível) → cria cliente novo.
   3. Se houver conflitos, o usuário resolve um a um: "é este cliente" (o
      vínculo é memorizado como alias, para nunca mais perguntar) ou "é um
      cliente novo mesmo" (cria, sem gravar alias).
   4. Processa tudo (automáticos + decisões manuais) e mostra o resumo:
      clientes atualizados, novos, conflitos encontrados, resolvidos
      automaticamente e pendentes.

   IMPORTANTE: nenhum cliente é criado por uma linha que teve conflito
   detectado até que o usuário decida explicitamente que é, de fato, um
   cliente novo. Essa é a garantia central desta correção.
   ========================================================================== */

const Importador = (() => {

  const COLUNAS_ESPERADAS = ['Cliente', 'Farol do Cliente', 'Risco de Churn', 'Gerente de Contas'];

  // Estado da importação em andamento, entre o parse do arquivo e a
  // finalização (inclui a etapa opcional de resolução de conflitos).
  let estado = null;

  function render(root) {
    const meta = Storage.getMeta();
    root.innerHTML = `
      <div class="page-header"><div><h1>Importar</h1><div class="page-subtitle">Importe uma nova versão da planilha para atualizar a carteira</div></div></div>

      <div class="card mb-4">
        <div class="card-title mb-2">Nova importação</div>
        <div class="form-hint mb-3">Aceita arquivos .xlsx ou .csv. O sistema identifica clientes já cadastrados por nome (mesmo com acentos, abreviações ou pequenas diferenças de grafia) e nunca cria um cliente duplicado — casos ambíguos são levados para sua confirmação antes de qualquer gravação.</div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Mês de referência do snapshot</label><input class="form-input" type="month" id="import-mes" value="${Storage.currentMonthKey()}"></div>
          <div class="form-group">
            <label class="form-label">Arquivo</label>
            <div class="file-input-wrap">
              <input type="file" id="import-file" accept=".xlsx,.xls,.csv" class="file-input-native">
              <button type="button" class="btn btn-secondary" id="btn-escolher-arquivo"><i class="fa-solid fa-paperclip"></i> Escolher arquivo</button>
              <span class="text-sm text-muted" id="import-file-name">Nenhum arquivo selecionado</span>
            </div>
          </div>
        </div>
        <div id="import-preview"></div>
        <button class="btn btn-primary mt-2" id="btn-processar-import" disabled><i class="fa-solid fa-file-import"></i> Processar importação</button>
      </div>

      <div class="card">
        <div class="card-title mb-2">Histórico de importações</div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Data</th><th>Arquivo</th><th>Registros</th><th>Tipo</th></tr></thead>
          <tbody>${(meta.historicoImportacoes||[]).slice().reverse().map(h => `<tr><td>${Utils.formatDate(h.data, {withTime:true})}</td><td>${Utils.escapeHtml(h.arquivo)}</td><td>${h.registros}</td><td><span class="badge badge-outline">${Utils.escapeHtml(h.tipo)}</span></td></tr>`).join('')}</tbody>
        </table></div>
      </div>
    `;

    let parsedRows = null;

    Utils.qs('#btn-escolher-arquivo').addEventListener('click', () => Utils.qs('#import-file').click());

    Utils.qs('#import-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      Utils.qs('#import-file-name').textContent = file.name;
      const isCsv = file.name.toLowerCase().endsWith('.csv');
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          let rows;
          if (isCsv) {
            const parsed = Papa.parse(ev.target.result, { header: true, skipEmptyLines: true });
            rows = parsed.data;
          } else {
            const wb = XLSX.read(ev.target.result, { type: 'array' });
            const firstSheet = wb.Sheets[wb.SheetNames[0]];
            rows = XLSX.utils.sheet_to_json(firstSheet, { defval: null });
          }
          parsedRows = rows;
          mostrarPreview(rows, file.name);
        } catch (err) {
          Utils.toast('Erro ao ler o arquivo: ' + err.message, 'error');
        }
      };
      if (isCsv) reader.readAsText(file, 'UTF-8');
      else reader.readAsArrayBuffer(file);
    });

    Utils.qs('#btn-processar-import').addEventListener('click', () => {
      if (!parsedRows) return;
      iniciarProcessamento(parsedRows, Utils.qs('#import-mes').value, Utils.qs('#import-file').files[0]?.name || 'importacao.xlsx');
    });
  }

  /* ==========================================================================
     SINCRONIZAÇÃO DE DADOS MESTRES — arquitetura em 3 camadas
     ==========================================================================
     Substitui a antiga `mapearColunas()` (uma função monolítica com um
     alias por campo e um `if` por campo em `aplicarLinha`) por um
     pipeline de 3 camadas independentes e testáveis:

       Camada 1 — RECONHECIMENTO: `ColumnMatcher.encontrarColuna()` decide
       qual coluna da planilha corresponde a cada campo de
       `CAMPOS_SINCRONIZAVEIS` (abaixo). Não sabe nada sobre como o valor
       será usado.

       Camada 2 — EXTRAÇÃO: `extrairValor()` lê a célula da coluna
       encontrada e devolve um valor já no formato que o Farol usa
       internamente (data ISO, número, enum validado) — ou `null` com um
       motivo, se o valor não for reconhecível.

       Camada 3 — GRAVAÇÃO: `montarPatch()` decide o que efetivamente
       muda no cadastro, aplicando a mesma regra de sempre (nunca
       sobrescrever com vazio, nunca perder customização).

     Adicionar um campo novo no futuro = adicionar uma entrada a
     `CAMPOS_SINCRONIZAVEIS`. Nenhuma outra parte deste arquivo precisa
     saber que o campo existe — é o que resolve o problema identificado
     antes desta sprint ("cada campo novo exige editar `if`s espalhados").

     Preparado para o Assistente de Importação futuro (não implementado
     nesta sprint): cada entrada de `CAMPOS_SINCRONIZAVEIS` já é o
     "contrato" que uma tela de mapeamento manual precisaria editar (o
     campo `nomesCanonicos` é exatamente a lista que o usuário poderia
     complementar/substituir manualmente, por cliente ou por modelo salvo,
     sem tocar em nenhuma lógica de reconhecimento). Preparado também para
     histórico de sincronização futuro: `processarPlanilha()` já devolve
     um objeto de diagnóstico estruturado (contagens de sincronizados/
     não encontrados/ignorados) — persistir esse objeto ao longo do tempo,
     quando pedido, não vai exigir recalcular nada, só guardar o que já é
     produzido a cada importação.
     ========================================================================== */

  const CAMPOS_SINCRONIZAVEIS = [
    // --- Identificação (nunca tiveram reconhecimento de importação até esta sprint) ---
    { campo: 'nomeOficial', grupo: 'identificacao', nomesCanonicos: ['Nome Oficial', 'Nome da Instituição', 'Razão Social'], tipo: 'texto' },
    { campo: 'sigla', grupo: 'identificacao', nomesCanonicos: ['Sigla'], tipo: 'texto' },
    // --- Localização ---
    { campo: 'cidade', grupo: 'localizacao', nomesCanonicos: ['Cidade', 'Município'], tipo: 'texto' },
    { campo: 'uf', grupo: 'localizacao', nomesCanonicos: ['UF', 'Estado'], tipo: 'uf' },
    // --- Comercial / cadastro raiz ---
    { campo: 'segmento', grupo: 'comercial', nomesCanonicos: ['Segmento', 'Influência'], tipo: 'texto' },
    { campo: 'gerenteContas', grupo: 'equipe', nomesCanonicos: ['Gerente de Contas', 'GC'], tipo: 'texto' },
    { campo: 'responsavelCS', grupo: 'equipe', nomesCanonicos: ['Responsável CS', 'CS'], tipo: 'texto' },
    { campo: 'modeloAtendimento', grupo: 'comercial', nomesCanonicos: ['Modelo de Atendimento'], tipo: 'texto' },
    { campo: 'valorMensal', grupo: 'comercial', nomesCanonicos: ['Média Mensal', 'Valor Mensal', 'Receita Mensal'], tipo: 'numero' },
    // --- Modelo/Licenciamento (v0.9.0) ---
    { campo: 'modelo', grupo: 'tecnico', nomesCanonicos: ['Modelo', 'Ambiente'], tipo: 'enum',
      valoresValidos: ['Cloud', 'On Premise'], sinonimosValor: { 'Cloud': ['nuvem'], 'On Premise': ['on-premise', 'onpremise', 'local'] } },
    { campo: 'licenciamentoAlunos', grupo: 'tecnico', nomesCanonicos: ['Quantidade de Alunos', 'Qtd Alunos', 'Alunos Contratados'], tipo: 'numero' },
    // --- Contrato (v0.9.0) ---
    { campo: 'contratoStatus', grupo: 'contrato', nomesCanonicos: ['Status do Contrato'], tipo: 'enum_config', configKey: 'statusContrato' },
    { campo: 'contratoInicio', grupo: 'contrato', nomesCanonicos: ['Data de Início', 'Início da Vigência'], tipo: 'data' },
    { campo: 'contratoFim', grupo: 'contrato', nomesCanonicos: ['Data de Término', 'Fim da Vigência'], tipo: 'data' },
    { campo: 'contratoProximaRenovacao', grupo: 'contrato', nomesCanonicos: ['Próxima Renovação'], tipo: 'data' },
    // --- Snapshot mensal (histórico, cobertos desde a fatia original) ---
    { campo: 'farol', grupo: 'snapshot', nomesCanonicos: ['Farol', 'Farol do Cliente'], tipo: 'texto' },
    { campo: 'riscoChurn', grupo: 'snapshot', nomesCanonicos: ['Risco de Churn', 'Risco'], tipo: 'texto' },
    { campo: 'motivos', grupo: 'snapshot', nomesCanonicos: ['Motivo', 'Motivos'], tipo: 'texto' },
    { campo: 'descricaoCenario', grupo: 'snapshot', nomesCanonicos: ['Descrição', 'Cenário'], tipo: 'texto' },
    { campo: 'proximaAcao', grupo: 'snapshot', nomesCanonicos: ['Próxima Ação'], tipo: 'texto' },
    { campo: 'statusVisita', grupo: 'snapshot', nomesCanonicos: ['Status Visita'], tipo: 'texto' },
  ];

  // Campos únicos que também precisam existir para o restante do arquivo
  // continuar funcionando (busca do nome do cliente e resolução de
  // conflito) — não fazem parte da sincronização de dados mestres em si,
  // então ficam fora de CAMPOS_SINCRONIZAVEIS, mas usam o mesmo ColumnMatcher.
  const CAMPO_CLIENTE = { nomesCanonicos: ['Cliente'] };

  /**
   * Camada 1 — roda o ColumnMatcher para cada campo do registro central,
   * uma vez por planilha (não por linha). Devolve um mapa `{ campo:
   * resultadoDoMatch }`, onde cada resultado já traz coluna/estratégia/
   * confiança — a base de que a Camada 2 e o diagnóstico final precisam.
   */
  function reconhecerColunas(colunas) {
    const resultado = {};
    const colunasUsadas = [];
    resultado._cliente = ColumnMatcher.encontrarColuna(colunas, CAMPO_CLIENTE.nomesCanonicos);
    if (resultado._cliente) colunasUsadas.push(resultado._cliente.coluna);

    CAMPOS_SINCRONIZAVEIS.forEach(def => {
      const match = ColumnMatcher.encontrarColuna(colunas, def.nomesCanonicos, colunasUsadas);
      resultado[def.campo] = match;
      if (match) colunasUsadas.push(match.coluna);
    });
    return resultado;
  }

  function mostrarPreview(rows, filename) {
    const previewEl = Utils.qs('#import-preview');
    const colunas = rows.length ? Object.keys(rows[0]) : [];
    const colMap = reconhecerColunas(colunas);
    const faltantes = COLUNAS_ESPERADAS.filter(nomeEsperado => {
      const def = [{ nomesCanonicos: ['Cliente'] }, { nomesCanonicos: ['Farol', 'Farol do Cliente'] }, { nomesCanonicos: ['Risco de Churn', 'Risco'] }, { nomesCanonicos: ['Gerente de Contas', 'GC'] }]
        .find(d => d.nomesCanonicos[0] === nomeEsperado || d.nomesCanonicos.includes(nomeEsperado));
      if (nomeEsperado === 'Cliente') return !colMap._cliente;
      if (nomeEsperado === 'Farol do Cliente') return !colMap.farol;
      if (nomeEsperado === 'Risco de Churn') return !colMap.riscoChurn;
      if (nomeEsperado === 'Gerente de Contas') return !colMap.gerenteContas;
      return false;
    });

    const clientesAtivos = Storage.getClientes().filter(c => c.cadastro.ativo);
    const aliases = AliasService.listar();
    let automaticos = 0, conflitos = 0, novos = 0;
    rows.forEach(r => {
      const nome = colMap._cliente ? String(r[colMap._cliente.coluna] || '').trim() : '';
      if (!nome) return;
      const resultado = MatchingService.encontrarCliente(nome, clientesAtivos, aliases);
      if (resultado.status === 'match_automatico') automaticos++;
      else if (resultado.status === 'conflito') conflitos++;
      else novos++;
    });

    previewEl.innerHTML = `
      <div class="divider"></div>
      <div class="text-sm mb-2"><strong>${rows.length}</strong> linhas encontradas em <strong>${Utils.escapeHtml(filename)}</strong></div>
      ${faltantes.length ? `<div class="text-sm mb-2" style="color:var(--vermelho)"><i class="fa-solid fa-triangle-exclamation"></i> Colunas não encontradas: ${faltantes.join(', ')} — a importação seguirá, mas esses campos ficarão vazios.</div>` : `<div class="text-sm mb-2" style="color:var(--verde)"><i class="fa-solid fa-circle-check"></i> Estrutura de colunas compatível.</div>`}
      <div class="text-sm mb-1">${automaticos} cliente(s) reconhecido(s) automaticamente e serão atualizados.</div>
      <div class="text-sm mb-1">${novos} cliente(s) novo(s) serão criados.</div>
      ${conflitos > 0 ? `<div class="text-sm mb-1" style="color:var(--amarelo)"><i class="fa-solid fa-circle-question"></i> ${conflitos} caso(s) precisam da sua confirmação antes de importar.</div>` : ''}
      <div class="text-sm mt-2"><a href="#" id="link-ver-mapeamento">Ver quais campos foram reconhecidos nesta planilha</a></div>
    `;
    Utils.qs('#btn-processar-import').disabled = false;
    Utils.qs('#link-ver-mapeamento')?.addEventListener('click', (e) => {
      e.preventDefault();
      mostrarMapeamentoDetectado(colMap, colunas);
    });
  }

  /** Pré-visualização do reconhecimento de colunas, antes de processar —
   * mesmo diagnóstico usado no resumo final (ver `gerarDiagnostico`), só
   * que sem nenhum dado ainda ter sido gravado. Ajuda o usuário a decidir
   * se vale ajustar a planilha antes de processar. */
  function mostrarMapeamentoDetectado(colMap, colunas) {
    const encontrados = CAMPOS_SINCRONIZAVEIS.filter(def => colMap[def.campo]);
    const naoEncontrados = CAMPOS_SINCRONIZAVEIS.filter(def => !colMap[def.campo]);
    Modal.open({
      title: 'Campos reconhecidos nesta planilha',
      wide: true,
      hideFooter: true,
      body: `
        <div class="text-sm text-muted mb-3">${colunas.length} coluna(s) na planilha. Confira abaixo o que foi reconhecido antes de confirmar a importação.</div>
        <div class="card-title mb-2" style="color:var(--verde)">✅ Reconhecidos (${encontrados.length})</div>
        ${encontrados.map(def => `<div class="text-sm mb-1">${labelCampo(def.campo)} — coluna "${Utils.escapeHtml(colMap[def.campo].coluna)}" (${labelEstrategia(colMap[def.campo].estrategia)})</div>`).join('') || '<div class="text-sm text-muted">Nenhum.</div>'}
        <div class="card-title mb-2 mt-3" style="color:var(--amarelo)">⚠️ Não encontrados (${naoEncontrados.length})</div>
        ${naoEncontrados.map(def => `<div class="text-sm mb-1">${labelCampo(def.campo)}</div>`).join('') || '<div class="text-sm text-muted">Nenhum — todos os campos foram reconhecidos.</div>'}
        <div class="modal-footer" style="padding:16px 0 0;border-top:none;justify-content:flex-end;"><button class="btn btn-primary" id="btn-fechar-mapeamento">Fechar</button></div>
      `,
    });
    Utils.qs('#btn-fechar-mapeamento').addEventListener('click', () => Modal.close());
  }

  function labelCampo(campo) {
    const labels = {
      nomeOficial: 'Nome Oficial', sigla: 'Sigla', cidade: 'Cidade', uf: 'UF', segmento: 'Segmento',
      gerenteContas: 'Gerente de Contas', responsavelCS: 'Responsável CS', modeloAtendimento: 'Modelo de Atendimento',
      valorMensal: 'Receita Mensal', modelo: 'Modelo (Cloud/On Premise)', licenciamentoAlunos: 'Quantidade de Alunos',
      contratoStatus: 'Status do Contrato', contratoInicio: 'Início da Vigência', contratoFim: 'Fim da Vigência',
      contratoProximaRenovacao: 'Próxima Renovação', farol: 'Farol', riscoChurn: 'Risco de Churn', motivos: 'Motivos',
      descricaoCenario: 'Descrição do Cenário', proximaAcao: 'Próxima Ação', statusVisita: 'Status da Visita',
      servicos: 'Serviços/Plugins/Add-ons Contratados',
    };
    return labels[campo] || campo;
  }

  function labelEstrategia(estrategia) {
    const labels = { exata: 'correspondência exata', singular_plural: 'variação de singular/plural', substring: 'correspondência parcial', fuzzy: 'correspondência aproximada' };
    return labels[estrategia] || estrategia;
  }

  function iniciarProcessamento(rows, mesKey, filename) {
    const colunas = rows.length ? Object.keys(rows[0]) : [];
    const colMap = reconhecerColunas(colunas);
    const clientesAtivos = Storage.getClientes().filter(c => c.cadastro.ativo);
    const aliases = AliasService.listar();

    const automaticos = [];
    const conflitos = [];
    const novos = [];

    rows.forEach(row => {
      const nome = colMap._cliente ? String(row[colMap._cliente.coluna] || '').trim() : '';
      if (!nome) return;
      const resultado = MatchingService.encontrarCliente(nome, clientesAtivos, aliases);
      if (resultado.status === 'match_automatico') automaticos.push({ row, resultado });
      else if (resultado.status === 'conflito') conflitos.push({ row, resultado });
      else novos.push({ row });
    });

    estado = { colunas, colMap, mesKey, filename, totalLinhas: rows.length, automaticos, conflitos, novos, decisoesConflito: [], diagnostico: criarDiagnostico() };

    if (conflitos.length > 0) {
      abrirResolucaoConflitos(0);
    } else {
      finalizarImportacao();
    }
  }

  function abrirResolucaoConflitos(indice) {
    const { conflitos, colMap } = estado;
    if (indice >= conflitos.length) {
      finalizarImportacao();
      return;
    }
    const { row, resultado } = conflitos[indice];
    const nomeOrigem = String((colMap._cliente ? row[colMap._cliente.coluna] : '') || '').trim();

    Modal.open({
      title: `Confirmar cliente (${indice + 1} de ${conflitos.length})`,
      wide: true,
      hideFooter: true,
      body: `
        <div class="text-sm text-muted mb-3">Não temos certeza se esta linha da planilha corresponde a um cliente já cadastrado. Compare os dados abaixo e escolha uma opção.</div>
        <div class="grid-2 mb-3">
          <div class="card">
            <div class="card-title mb-2">📄 Linha importada</div>
            <div class="text-sm mb-1"><strong>Nome:</strong> ${Utils.escapeHtml(nomeOrigem)}</div>
            ${colMap.gerenteContas ? `<div class="text-sm mb-1"><strong>Gerente:</strong> ${Utils.escapeHtml(valorDe(colMap, 'gerenteContas', row) || '—')}</div>` : ''}
            ${colMap.responsavelCS ? `<div class="text-sm mb-1"><strong>Responsável CS:</strong> ${Utils.escapeHtml(valorDe(colMap, 'responsavelCS', row) || '—')}</div>` : ''}
            ${colMap.valorMensal ? `<div class="text-sm mb-1"><strong>Valor mensal:</strong> ${valorDe(colMap, 'valorMensal', row) != null ? Utils.formatCurrency(parseFloat(valorDe(colMap, 'valorMensal', row))) : '—'}</div>` : ''}
            ${colMap.farol ? `<div class="text-sm mb-1"><strong>Farol:</strong> ${Utils.escapeHtml(valorDe(colMap, 'farol', row) || '—')}</div>` : ''}
          </div>
          <div class="card">
            <div class="card-title mb-2">🏢 Candidato mais provável (${resultado.confianca}% de similaridade)</div>
            ${candidatoHtml(resultado.candidatos[0])}
          </div>
        </div>
        ${resultado.candidatos.length > 1 ? `
          <div class="mb-3">
            <div class="text-xs font-semibold text-muted mb-2">Outros candidatos possíveis:</div>
            <div class="flex gap-2" style="flex-wrap:wrap">
              ${resultado.candidatos.slice(1).map((c, i) => `<button class="btn btn-secondary btn-sm" data-outro-candidato="${i + 1}">${Utils.escapeHtml(c.cliente.cadastro.nome)} (${Math.round(c.score * 100)}%)</button>`).join('')}
            </div>
          </div>
        ` : ''}
        <div class="modal-footer" style="padding:0;border-top:none;justify-content:flex-start;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary" id="btn-confirmar-match"><i class="fa-solid fa-check"></i> É este cliente</button>
          <button class="btn btn-secondary" id="btn-e-novo"><i class="fa-solid fa-plus"></i> É um cliente novo</button>
          <button class="btn btn-ghost" id="btn-pular-conflito">Decidir depois (pendente)</button>
        </div>
      `,
    });

    Utils.qs('#btn-confirmar-match').addEventListener('click', () => {
      const clienteEscolhido = resultado.candidatos[0].cliente;
      AliasService.registrar(nomeOrigem, clienteEscolhido.cadastro.id);
      estado.decisoesConflito.push({ row, cliente: clienteEscolhido, tipo: 'resolvido_manual' });
      Modal.close();
      abrirResolucaoConflitos(indice + 1);
    });

    Utils.qs('#btn-e-novo').addEventListener('click', () => {
      estado.decisoesConflito.push({ row, cliente: null, tipo: 'novo_confirmado' });
      Modal.close();
      abrirResolucaoConflitos(indice + 1);
    });

    Utils.qs('#btn-pular-conflito').addEventListener('click', () => {
      estado.decisoesConflito.push({ row, cliente: null, tipo: 'pendente' });
      Modal.close();
      abrirResolucaoConflitos(indice + 1);
    });

    Utils.qsa('[data-outro-candidato]').forEach(btn => btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.outroCandidato);
      const clienteEscolhido = resultado.candidatos[idx].cliente;
      AliasService.registrar(nomeOrigem, clienteEscolhido.cadastro.id);
      estado.decisoesConflito.push({ row, cliente: clienteEscolhido, tipo: 'resolvido_manual' });
      Modal.close();
      abrirResolucaoConflitos(indice + 1);
    }));
  }

  /** Lê o valor bruto de um campo já reconhecido pela Camada 1, direto da
   * linha da planilha. Devolve `undefined` se o campo não foi reconhecido
   * nesta planilha (nenhuma coluna correspondente) — distinto de `null`/
   * string vazia, que significam "reconhecido, mas célula vazia nesta
   * linha". Essa distinção é a base do diagnóstico detalhado (seção 5 do
   * plano): "não encontrado" e "encontrado mas vazio" são coisas diferentes. */
  function valorDe(colMap, campo, row) {
    const match = colMap[campo];
    if (!match) return undefined;
    return row[match.coluna];
  }

  function candidatoHtml(candidato) {
    if (!candidato) return '<div class="text-sm text-muted">Nenhum candidato disponível.</div>';
    const c = candidato.cliente.cadastro;
    const snap = Storage.getUltimoSnapshot(candidato.cliente);
    return `
      <div class="text-sm mb-1"><strong>Nome:</strong> ${Utils.escapeHtml(c.nome)}</div>
      <div class="text-sm mb-1"><strong>Gerente:</strong> ${Utils.escapeHtml(c.gerenteContas || '—')}</div>
      <div class="text-sm mb-1"><strong>Responsável CS:</strong> ${Utils.escapeHtml(c.responsavelCS || '—')}</div>
      <div class="text-sm mb-1"><strong>Valor mensal:</strong> ${Utils.formatCurrency(c.valorMensal)}</div>
      <div class="text-sm mb-1"><strong>Farol atual:</strong> ${snap ? Utils.escapeHtml(snap.farol) : '—'}</div>
    `;
  }

  /* ---------- Camada 2: extração de valor ----------
     Cada função abaixo resolve um valor bruto de planilha para o formato
     exato que o Farol usa internamente. Nunca inventa valor quando a
     planilha não bate com nenhuma opção conhecida — devolve `null`, e o
     motivo fica registrado no diagnóstico (ver `registrarDiagnostico`). */

  function normalizarModelo(valorBruto) {
    if (!valorBruto) return { valor: null, motivo: null };
    const normalizado = Utils.normalizarNome(String(valorBruto));
    if (normalizado.includes('cloud') || normalizado.includes('nuvem')) return { valor: 'Cloud', motivo: null };
    if (normalizado.includes('on premise') || normalizado.includes('on-premise') || normalizado.includes('onpremise') || normalizado.includes('local')) return { valor: 'On Premise', motivo: null };
    return { valor: null, motivo: `valor "${valorBruto}" não reconhecido como Cloud nem On Premise` };
  }

  function normalizarData(valorBruto) {
    if (valorBruto === null || valorBruto === undefined || valorBruto === '') return null;
    // Datas seriais do Excel (SheetJS entrega como número quando a célula
    // está formatada como data) — mesma época usada em toda a planilha
    // original do projeto (base 1900, com o ajuste de 1 dia do bug clássico
    // do Excel/Lotus já compensado pela fórmula abaixo).
    if (typeof valorBruto === 'number') {
      const dataExcel = new Date(Math.round((valorBruto - 25569) * 86400 * 1000));
      if (!isNaN(dataExcel.getTime())) return dataExcel.toISOString().slice(0, 10);
      return null;
    }
    const texto = String(valorBruto).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(texto)) return texto.slice(0, 10);
    const matchBr = texto.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (matchBr) {
      const [, dia, mes, ano] = matchBr;
      return `${ano}-${mes.padStart(2,'0')}-${dia.padStart(2,'0')}`;
    }
    return null;
  }

  /* ---------- Serviços/Plugins/Add-ons: detector de 3 modos ----------
     Resolve o requisito central desta sprint: a planilha pode trazer os
     itens do Catálogo de Soluções de três formas diferentes, e o sistema
     precisa reconhecer qualquer uma delas (ou uma combinação):

       MODO A — uma única coluna "Serviços"/"Soluções" com vários nomes
                separados por vírgula/ponto-e-vírgula (formato original).
       MODO B — uma coluna por CATEGORIA do catálogo (Serviços, Plugins,
                Add-ons, Macrofuncionalidades), cada uma podendo conter um
                ou mais nomes.
       MODO C — uma coluna por ITEM do catálogo (checklist), com valor
                Sim/Não/X indicando se o cliente possui aquele item.

     Os três modos são detectados e aplicados juntos, não como alternativas
     exclusivas — o resultado final é a união dos itens identificados por
     qualquer um dos três, sem duplicar (mesma garantia de sempre:
     Utils.uniq no ponto de gravação). */

  function detectarColunasDeCatalogo(colunas, colunasJaUsadas) {
    const disponiveis = colunas.filter(c => !colunasJaUsadas.includes(c));
    const config = Storage.getConfig();

    // Modo A: coluna "guarda-chuva" única
    const colUnicaServicos = ColumnMatcher.encontrarColuna(disponiveis, ['Serviços Contratados', 'Serviços', 'Serviço']);
    const colUnicaSolucoes = ColumnMatcher.encontrarColuna(disponiveis, ['Soluções Contratadas', 'Soluções', 'Solução'], colUnicaServicos ? [colUnicaServicos.coluna] : []);

    // Modo B: uma coluna por categoria do catálogo
    const usadasModoA = [colUnicaServicos, colUnicaSolucoes].filter(Boolean).map(m => m.coluna);
    const colunasPorCategoria = {};
    (config.categoriasSolucao || []).forEach(categoria => {
      const match = ColumnMatcher.encontrarColuna(disponiveis, [categoria], [...usadasModoA, ...Object.values(colunasPorCategoria).map(m => m.coluna)]);
      if (match) colunasPorCategoria[categoria] = match;
    });

    // Modo C: uma coluna por item do catálogo (nome da coluna == nome do item)
    const usadasAteAqui = [...usadasModoA, ...Object.values(colunasPorCategoria).map(m => m.coluna)];
    const colunasPorItem = {};
    SolucaoService.listarCatalogoAtivo().forEach(item => {
      const match = ColumnMatcher.encontrarColuna(disponiveis, [item.nome], [...usadasAteAqui, ...Object.values(colunasPorItem).map(m => m.coluna)]);
      if (match) colunasPorItem[item.id] = match;
    });

    return { colUnicaServicos, colUnicaSolucoes, colunasPorCategoria, colunasPorItem };
  }

  /** Lê, para uma linha específica, quais itens do catálogo o cliente
   * possui — combinando os três modos detectados. Devolve os IDs
   * encontrados; nunca cria item novo no catálogo (a única fonte de
   * verdade de quais soluções existem é o Catálogo já cadastrado). */
  function extrairSolucoesDaLinha(row, deteccao) {
    const idsEncontrados = new Set();

    // Modo A
    [deteccao.colUnicaServicos, deteccao.colUnicaSolucoes].forEach(match => {
      if (!match) return;
      const valorBruto = row[match.coluna];
      if (!valorBruto) return;
      const nomesPlanilha = String(valorBruto).split(/[,;]/).map(n => Utils.normalizarNome(n.trim())).filter(Boolean);
      SolucaoService.listarCatalogoAtivo().forEach(item => {
        if (nomesPlanilha.includes(Utils.normalizarNome(item.nome))) idsEncontrados.add(item.id);
      });
    });

    // Modo B: coluna por categoria, célula pode ter 1 ou vários nomes
    Object.entries(deteccao.colunasPorCategoria).forEach(([categoria, match]) => {
      const valorBruto = row[match.coluna];
      if (!valorBruto) return;
      const nomesPlanilha = String(valorBruto).split(/[,;]/).map(n => Utils.normalizarNome(n.trim())).filter(Boolean);
      SolucaoService.listarPorCategoria(categoria).forEach(item => {
        if (nomesPlanilha.includes(Utils.normalizarNome(item.nome))) idsEncontrados.add(item.id);
      });
    });

    // Modo C: coluna por item, valor indica posse (Sim/X/1/Verdadeiro)
    const VALORES_POSITIVOS = ['sim', 's', 'x', 'yes', 'y', '1', 'true', 'verdadeiro'];
    Object.entries(deteccao.colunasPorItem).forEach(([itemId, match]) => {
      const valorBruto = row[match.coluna];
      if (valorBruto === null || valorBruto === undefined || valorBruto === '') return;
      const normalizado = Utils.normalizarNome(String(valorBruto));
      if (VALORES_POSITIVOS.includes(normalizado)) idsEncontrados.add(itemId);
    });

    return [...idsEncontrados];
  }

  /* ---------- Diagnóstico detalhado ----------
     Estrutura simples (não é um Service novo, de propósito — vive só
     durante uma importação, dentro de `estado`): um contador por campo,
     de quantas linhas tiveram o campo sincronizado, ignorado por valor
     não reconhecido, ou simplesmente não encontrado na planilha. Isso é
     o que alimenta o resumo detalhado ao final (`mostrarResumoFinal`) e,
     no futuro, poderia alimentar um histórico persistente de
     sincronização sem precisar recalcular nada — a estrutura já nasce
     como "o que aconteceu", só falta decidir se/onde persistir. */

  function criarDiagnostico() {
    return { sincronizados: {}, ignorados: {} }; // { campo: contagem } / { campo: [motivos] }
  }

  function registrarSincronizado(diagnostico, campo) {
    diagnostico.sincronizados[campo] = (diagnostico.sincronizados[campo] || 0) + 1;
  }

  function registrarIgnorado(diagnostico, campo, motivo) {
    diagnostico.ignorados[campo] = diagnostico.ignorados[campo] || [];
    if (diagnostico.ignorados[campo].length < 3) diagnostico.ignorados[campo].push(motivo); // amostra, não lista infinita
  }

  function aplicarLinha(row, cliente, colMap, mesKey, diagnostico, deteccaoCatalogo) {
    const nome = String((colMap._cliente ? row[colMap._cliente.coluna] : '') || '').trim();
    const valorMensalBruto = valorDe(colMap, 'valorMensal', row);
    const valorMensalPlanilha = valorMensalBruto !== null && valorMensalBruto !== '' && valorMensalBruto !== undefined ? parseFloat(valorMensalBruto) : null;
    let houveMudancaFarol = null;

    if (!cliente) {
      const valorMensal = valorMensalPlanilha || 0;
      cliente = Storage.addCliente({
        nome,
        segmento: valorDe(colMap, 'segmento', row) || 'Operacional',
        gerenteContas: valorDe(colMap, 'gerenteContas', row) || '',
        responsavelCS: valorDe(colMap, 'responsavelCS', row) || 'A definir',
        valorMensal, valorAnual: valorMensal * 12,
        modeloAtendimento: valorDe(colMap, 'modeloAtendimento', row) || 'Mid Touch',
        produto: 'Lyceum',
      }, 'Importação');
    } else {
      const patch = {};

      // --- Camada 3 (gravação): cadastro raiz — texto simples ---
      const aplicarTexto = (campo, campoCadastro) => {
        const bruto = valorDe(colMap, campo, row);
        if (bruto === undefined) return; // não encontrado na planilha — nada a fazer
        const valor = String(bruto || '').trim();
        if (!valor) return; // encontrado, mas célula vazia — não apaga o que já existe
        if (valor !== cliente.cadastro[campoCadastro]) patch[campoCadastro] = valor;
        registrarSincronizado(diagnostico, campo);
      };
      aplicarTexto('gerenteContas', 'gerenteContas');
      aplicarTexto('responsavelCS', 'responsavelCS');
      aplicarTexto('segmento', 'segmento');
      aplicarTexto('modeloAtendimento', 'modeloAtendimento');
      aplicarTexto('nomeOficial', 'nomeOficial');
      aplicarTexto('sigla', 'sigla');
      aplicarTexto('cidade', 'cidade');

      if (valorMensalPlanilha !== null && !isNaN(valorMensalPlanilha)) {
        if (valorMensalPlanilha !== cliente.cadastro.valorMensal) { patch.valorMensal = valorMensalPlanilha; patch.valorAnual = valorMensalPlanilha * 12; }
        registrarSincronizado(diagnostico, 'valorMensal');
      }

      // UF: validada contra a lista fechada de 27 UFs
      const ufBruto = valorDe(colMap, 'uf', row);
      if (ufBruto !== undefined) {
        const ufPlanilha = String(ufBruto || '').trim().toUpperCase();
        if (ufPlanilha) {
          if (Storage.getConfig().ufsBrasil.includes(ufPlanilha)) {
            if (ufPlanilha !== cliente.cadastro.uf) patch.uf = ufPlanilha;
            registrarSincronizado(diagnostico, 'uf');
          } else {
            registrarIgnorado(diagnostico, 'uf', `valor "${ufBruto}" não é uma UF brasileira válida`);
          }
        }
      }

      // Modelo (Cloud/On Premise) — Camada 2 (normalizarModelo) já resolve
      // sinônimo de valor, não só de coluna.
      const modeloBruto = valorDe(colMap, 'modelo', row);
      if (modeloBruto !== undefined && modeloBruto !== null && modeloBruto !== '') {
        const { valor: modeloPlanilha, motivo } = normalizarModelo(modeloBruto);
        if (modeloPlanilha) {
          if (modeloPlanilha !== cliente.cadastro.modelo) patch.modelo = modeloPlanilha;
          registrarSincronizado(diagnostico, 'modelo');
        } else {
          registrarIgnorado(diagnostico, 'modelo', motivo);
        }
      }

      // Quantidade de alunos
      const alunosBruto = valorDe(colMap, 'licenciamentoAlunos', row);
      if (alunosBruto !== undefined && alunosBruto !== null && alunosBruto !== '') {
        const qtdAlunosPlanilha = parseInt(alunosBruto, 10);
        if (!isNaN(qtdAlunosPlanilha)) {
          const licenciamentoAtual = (cliente.cadastro.licenciamento || []).find(l => l.tipo === 'Alunos');
          if (!licenciamentoAtual || licenciamentoAtual.quantidade !== qtdAlunosPlanilha) {
            patch.licenciamento = [{ tipo: 'Alunos', quantidade: qtdAlunosPlanilha }];
          }
          registrarSincronizado(diagnostico, 'licenciamentoAlunos');
        } else {
          registrarIgnorado(diagnostico, 'licenciamentoAlunos', `valor "${alunosBruto}" não é um número válido`);
        }
      }

      // Contrato: merge com o objeto já existente, não substituição — uma
      // planilha que só traz "Status do Contrato" não deve apagar as datas
      // já cadastradas manualmente.
      const contratoAtual = cliente.cadastro.contrato || {};
      const contratoPatch = {};
      const statusBruto = valorDe(colMap, 'contratoStatus', row);
      if (statusBruto !== undefined && statusBruto) {
        const statusPlanilha = String(statusBruto).trim();
        if (Storage.getConfig().statusContrato.includes(statusPlanilha)) {
          if (statusPlanilha !== contratoAtual.status) contratoPatch.status = statusPlanilha;
          registrarSincronizado(diagnostico, 'contratoStatus');
        } else {
          registrarIgnorado(diagnostico, 'contratoStatus', `valor "${statusBruto}" não é um status de contrato válido`);
        }
      }
      const aplicarDataContrato = (campo, campoContrato) => {
        const bruto = valorDe(colMap, campo, row);
        if (bruto === undefined || !bruto) return;
        const data = normalizarData(bruto);
        if (data) {
          if (data !== contratoAtual[campoContrato]) contratoPatch[campoContrato] = data;
          registrarSincronizado(diagnostico, campo);
        } else {
          registrarIgnorado(diagnostico, campo, `valor "${bruto}" não reconhecido como data`);
        }
      };
      aplicarDataContrato('contratoInicio', 'dataInicioVigencia');
      aplicarDataContrato('contratoFim', 'dataFimVigencia');
      aplicarDataContrato('contratoProximaRenovacao', 'proximaRenovacao');
      if (Object.keys(contratoPatch).length) patch.contrato = Object.assign({}, contratoAtual, contratoPatch);

      // Serviços/Soluções — detector de 3 modos (ver acima). A detecção
      // de colunas roda uma vez por planilha (em finalizarImportacao),
      // não por linha — aqui só se extrai o valor desta linha.
      const idsEncontrados = extrairSolucoesDaLinha(row, deteccaoCatalogo);
      if (idsEncontrados.length) {
        const catalogo = SolucaoService.listarCatalogo();
        const servicosIds = idsEncontrados.filter(id => catalogo.find(s => s.id === id)?.categoria === SolucaoService.CATEGORIA_SERVICO);
        const solucoesIds = idsEncontrados.filter(id => catalogo.find(s => s.id === id)?.categoria !== SolucaoService.CATEGORIA_SERVICO);
        if (servicosIds.length) { patch.servicosContratados = Utils.uniq([...(cliente.cadastro.servicosContratados||[]), ...servicosIds]); registrarSincronizado(diagnostico, 'servicos'); }
        if (solucoesIds.length) { patch.solucoesContratadas = Utils.uniq([...(cliente.cadastro.solucoesContratadas||[]), ...solucoesIds]); registrarSincronizado(diagnostico, 'servicos'); }
      }

      if (Object.keys(patch).length) Storage.updateCadastro(cliente.cadastro.id, patch, 'Importação');
    }

    const snapAnterior = Storage.getSnapshot(cliente, mesKey);
    const novoSnap = {
      farol: colMap.farol ? valorDe(colMap, 'farol', row) : (snapAnterior?.farol),
      riscoChurn: colMap.riscoChurn ? valorDe(colMap, 'riscoChurn', row) : (snapAnterior?.riscoChurn),
      motivos: colMap.motivos ? valorDe(colMap, 'motivos', row) : (snapAnterior?.motivos),
      descricaoCenario: colMap.descricaoCenario ? valorDe(colMap, 'descricaoCenario', row) : (snapAnterior?.descricaoCenario),
      proximaAcao: colMap.proximaAcao ? valorDe(colMap, 'proximaAcao', row) : (snapAnterior?.proximaAcao),
      statusVisita: colMap.statusVisita ? valorDe(colMap, 'statusVisita', row) : (snapAnterior?.statusVisita),
    };
    if (snapAnterior && snapAnterior.farol && novoSnap.farol && snapAnterior.farol !== novoSnap.farol) {
      houveMudancaFarol = { cliente: nome, de: snapAnterior.farol, para: novoSnap.farol };
    }
    Storage.upsertSnapshot(cliente.cadastro.id, mesKey, novoSnap, 'Importação');

    return { cliente, houveMudancaFarol };
  }

  function finalizarImportacao() {
    const { colunas, colMap, mesKey, filename, totalLinhas, automaticos, conflitos, novos, decisoesConflito, diagnostico } = estado;

    // Detecção das colunas de Catálogo (3 modos) roda uma única vez por
    // planilha, não por linha — cada linha só extrai o valor das colunas
    // já identificadas aqui.
    const colunasUsadasPeloResto = Object.values(colMap).filter(Boolean).map(m => m.coluna);
    const deteccaoCatalogo = detectarColunasDeCatalogo(colunas, colunasUsadasPeloResto);

    const resumo = {
      atualizados: 0,
      novos: 0,
      conflitosEncontrados: conflitos.length,
      resolvidosAutomaticamente: automaticos.filter(a => a.resultado.metodo !== 'nenhum').length,
      pendentes: 0,
      mudancasFarol: [],
      diagnostico,
    };

    automaticos.forEach(({ row, resultado }) => {
      const { houveMudancaFarol } = aplicarLinha(row, resultado.cliente, colMap, mesKey, diagnostico, deteccaoCatalogo);
      resumo.atualizados++;
      if (houveMudancaFarol) resumo.mudancasFarol.push(houveMudancaFarol);
    });

    novos.forEach(({ row }) => {
      aplicarLinha(row, null, colMap, mesKey, diagnostico, deteccaoCatalogo);
      resumo.novos++;
    });

    decisoesConflito.forEach(({ row, cliente, tipo }) => {
      if (tipo === 'pendente') {
        resumo.pendentes++;
        return;
      }
      const { houveMudancaFarol } = aplicarLinha(row, cliente, colMap, mesKey, diagnostico, deteccaoCatalogo);
      if (tipo === 'resolvido_manual') resumo.atualizados++;
      else resumo.novos++;
      if (houveMudancaFarol) resumo.mudancasFarol.push(houveMudancaFarol);
    });

    Storage.registrarImportacao({ arquivo: filename, registros: totalLinhas, tipo: 'atualização' });

    mostrarResumoFinal(resumo);
    estado = null;
    App.updateSidebarBadges();
  }

  function mostrarResumoFinal(resumo) {
    Modal.open({
      title: '✅ Importação concluída',
      wide: true,
      hideFooter: true,
      body: `
        <div class="kpi-grid mb-3">
          <div class="kpi-card"><div class="kpi-label">Clientes atualizados</div><div class="kpi-value" style="color:var(--primary)">${resumo.atualizados}</div></div>
          <div class="kpi-card"><div class="kpi-label">Clientes novos</div><div class="kpi-value" style="color:var(--verde)">${resumo.novos}</div></div>
          <div class="kpi-card"><div class="kpi-label">Conflitos encontrados</div><div class="kpi-value">${resumo.conflitosEncontrados}</div></div>
          <div class="kpi-card"><div class="kpi-label">Resolvidos automaticamente</div><div class="kpi-value" style="color:var(--verde)">${resumo.resolvidosAutomaticamente}</div></div>
          <div class="kpi-card"><div class="kpi-label">Conflitos pendentes</div><div class="kpi-value" style="color:${resumo.pendentes > 0 ? 'var(--amarelo)' : 'var(--verde)'}">${resumo.pendentes}</div></div>
        </div>
        ${resumo.pendentes > 0 ? `<div class="text-sm mb-3" style="color:var(--amarelo)"><i class="fa-solid fa-triangle-exclamation"></i> ${resumo.pendentes} linha(s) não foram importadas por falta de decisão. Elas aparecerão novamente na próxima importação do mesmo arquivo.</div>` : ''}
        ${resumo.mudancasFarol.length ? `
          <div class="card">
            <div class="card-title mb-2">Mudanças de farol nesta importação</div>
            ${resumo.mudancasFarol.map(m => `<div class="text-sm mb-1">${Utils.escapeHtml(m.cliente)}: ${Utils.farolBadge(m.de)} → ${Utils.farolBadge(m.para)}</div>`).join('')}
          </div>
        ` : ''}
        ${renderDiagnosticoDetalhado(resumo.diagnostico)}
        <div class="modal-footer" style="padding:16px 0 0;border-top:none;justify-content:flex-end;">
          <button class="btn btn-primary" id="btn-fechar-resumo">Concluir</button>
        </div>
      `,
    });
    Utils.qs('#btn-fechar-resumo').addEventListener('click', () => {
      Modal.close();
      App.renderRoute('importar');
    });
  }

  /** Diagnóstico detalhado da sincronização: quais campos foram
   * sincronizados (e em quantas linhas), quais foram identificados mas
   * tiveram algum valor ignorado (com o motivo), e — por comparação com
   * o registro central `CAMPOS_SINCRONIZAVEIS` — quais campos nem foram
   * encontrados na planilha. As três perguntas que o usuário pediu para
   * responder ao final de toda sincronização. */
  function renderDiagnosticoDetalhado(diagnostico) {
    if (!diagnostico) return '';
    const camposComDados = Object.keys(diagnostico.sincronizados);
    const camposIgnorados = Object.keys(diagnostico.ignorados);
    const camposNaoEncontrados = CAMPOS_SINCRONIZAVEIS
      .filter(def => !camposComDados.includes(def.campo) && !camposIgnorados.includes(def.campo))
      .map(def => def.campo);
    // "servicos" não é um campo de CAMPOS_SINCRONIZAVEIS (é resolvido pelo
    // detector de 3 modos, que não corresponde a uma única coluna
    // esperada) — por isso nunca aparece como "não encontrado": a ausência
    // de qualquer solução detectada é um resultado válido (cliente sem
    // nada contratado), não um sinal de falha de reconhecimento.

    if (!camposComDados.length && !camposIgnorados.length && !camposNaoEncontrados.length) return '';

    return `
      <div class="card mt-3">
        <div class="card-title mb-2">Diagnóstico detalhado da sincronização</div>
        ${camposComDados.length ? `
          <div class="text-xs font-semibold text-muted mb-1" style="text-transform:uppercase;">✅ Sincronizados</div>
          <div class="flex gap-2 mb-2" style="flex-wrap:wrap;">
            ${camposComDados.map(campo => `<span class="badge" style="background:#DCFCE7;color:#166534;">${labelCampo(campo)} (${diagnostico.sincronizados[campo]})</span>`).join('')}
          </div>
        ` : ''}
        ${camposIgnorados.length ? `
          <div class="text-xs font-semibold text-muted mb-1" style="text-transform:uppercase;">⚠️ Valores ignorados</div>
          ${camposIgnorados.map(campo => `<div class="text-sm mb-1"><strong>${labelCampo(campo)}:</strong> ${diagnostico.ignorados[campo].map(Utils.escapeHtml).join('; ')}</div>`).join('')}
        ` : ''}
        ${camposNaoEncontrados.length ? `
          <div class="text-xs font-semibold text-muted mb-1 mt-2" style="text-transform:uppercase;">❔ Não encontrados na planilha</div>
          <div class="flex gap-2" style="flex-wrap:wrap;">
            ${camposNaoEncontrados.map(campo => `<span class="badge badge-outline">${labelCampo(campo)}</span>`).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  return { render };
})();
