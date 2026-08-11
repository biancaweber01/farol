/* ==========================================================================
   data-service.js — DataService
   ==========================================================================
   Ponto único de leitura e gravação de dados da aplicação. Hoje a
   implementação interna usa localStorage (síncrona), mas a API pública é
   deliberadamente desenhada para funcionar também com uma API REST no
   futuro (assíncrona) sem que nenhuma tela precise ser alterada:

   - Toda função de leitura já retorna algo "await-ável": hoje devolve o
     valor direto, mas todo chamador que usar `await DataService.algo()`
     continua funcionando sem mudança quando a implementação virar uma
     Promise de verdade (uma Promise resolvida e um valor direto são ambos
     "await-áveis" da perspectiva de quem chama).
   - Nenhum outro módulo do sistema deve acessar `localStorage` ou
     `window.SEED_CLIENTES` diretamente para dados de cliente — a partir
     desta versão, esse acesso é exclusivo do DataService.
   - Regras de negócio (auditoria de histórico, cálculo de score, etc.)
     NÃO pertencem ao DataService — ele só sabe ler e gravar. Regras ficam
     nos *Services de domínio (ex: ClienteService) ou nos motores
     existentes (Health, Insights), que continuam iguais nesta fase.

   ESCOPO DA FATIA 1: Somente a entidade "cliente" (cadastro + snapshots +
   sub-coleções dentro do cliente) foi migrada para o DataService.

   ESCOPO DA FATIA 3 (esta versão): Config, meta (histórico de importações)
   e filtros favoritos passaram a ser servidos também pelo DataService.
   Antes, filtros favoritos viviam numa chave de localStorage própria
   ('cslyceum_filtros_fav'), separada do blob principal — nesta fatia eles
   foram unificados dentro do mesmo _db, com migração automática dos dados
   já salvos na chave antiga (ver _load abaixo), para que ninguém perca
   filtros já criados. Config e meta já viviam dentro do _db desde o
   início (o módulo Storage só não os expunha publicamente por aqui) —
   nesta fatia o DataService passou a expor funções próprias para eles.
   ========================================================================== */

const DataService = (() => {

  const DB_KEY = 'cslyceum_db_v1';
  const SCHEMA_VERSION = 1;

  const DEFAULT_CONFIG = {
    versao: SCHEMA_VERSION,
    usuarioAtual: 'Bianca Weber',
    pesosHealthScore: {
      // Nota: "tempo sem interação" não é um componente separado — ele já está
      // embutido na lógica de scoreVisita/scoreContato (Health.js), por isso não
      // existe um peso próprio aqui. Os 8 componentes abaixo somam 100.
      financeiro: 15,
      influencia: 10,
      sacs: 15,
      visita: 15,
      contato: 10,
      proximaAcao: 10,
      farol: 15,
      planoAcao: 10,
    },
    farois: ['Verde', 'Amarelo', 'Vermelho', 'Crítico'],
    riscos: ['Baixo', 'Moderado', 'Alto', 'Crítico'],
    segmentos: ['Estratégico', 'Revelante', 'Operacional'],
    modelosAtendimento: ['High Touch', 'Mid Touch', 'Low Touch', 'Tech Touch'],
    categoriasMotivo: ['Suporte', 'Fábrica', 'Implantação', 'Financeiro', 'Projetos', 'Infra', 'Sustentação', 'Comunicação / Governança', 'Sem Criticidade', 'Outro'],
    // Área responsável por um tópico de Plano de Ação — lista própria,
    // deliberadamente separada de categoriasMotivo (que descreve o motivo
    // geral do mês do cliente, um conceito diferente), para as duas nunca
    // se misturarem numa única fonte de configuração. Populada a partir
    // dos mesmos valores de categoriasMotivo, exceto "Sem Criticidade"
    // (não representa uma área responsável) — decisão aprovada.
    categoriasArea: ['Suporte', 'Fábrica', 'Implantação', 'Financeiro', 'Projetos', 'Infra', 'Sustentação', 'Comunicação / Governança', 'Outro'],
    categoriasAnotacao: ['Percepção do CS', 'Comercial', 'Financeiro', 'Suporte', 'Relacionamento', 'Renovação', 'Outro'],
    // Sinais de Risco (v0.8.0) — categoria agrupa tipos relacionados; a
    // categoria "Outro" não tem tipos fixos (a descrição é obrigatória
    // nesse caso, ver validação em RiscoService).
    categoriasSinalRisco: ['Comercial', 'Relacionamento', 'Engajamento', 'Operacional', 'Outro'],
    tiposSinalRiscoPorCategoria: {
      'Comercial': [
        'Cliente solicitou cancelamento',
        'Cliente informou que está avaliando concorrentes',
        'Cliente informou que abriu RFP/RFI',
        'Cliente cancelou um serviço contratado',
        'Cliente reduziu quantidade de licenças (Downgrade)',
        'Cliente solicitou renegociação contratual',
        'Cliente informou redução de orçamento',
        'Cliente informou que não pretende renovar',
      ],
      'Relacionamento': [
        'Cliente demonstrou insatisfação',
        'Cliente escalonou o assunto para diretoria',
        'Cliente trocou ponto focal interno',
        'Cliente perdeu patrocinador interno',
        'Cliente trocou reitor/diretoria',
        'Cliente solicitou reunião com a gestão',
        'Cliente questionou a continuidade da parceria',
      ],
      'Engajamento': [
        'Cliente não responde aos contatos',
        'Cliente cancelou reuniões recorrentes',
        'Cliente não participa dos acompanhamentos',
        'Cliente apresenta baixa utilização da solução',
        'Cliente deixou de executar o plano de ação',
      ],
      'Operacional': [
        'Grande volume de SACs',
        'SAC crítico em aberto',
        'Reclamações recorrentes',
        'Projeto parado',
        'Pendências sem evolução',
      ],
      'Outro': [],
    },
    gravidadesSinalRisco: ['Baixa', 'Média', 'Alta', 'Crítica'],
    statusSinalRisco: ['Identificado', 'Em acompanhamento', 'Resolvido', 'Encerrado sem ação'],
    // Evolução da Página do Cliente (v0.8.0 — "Central de Informações")
    modelosImplantacao: ['Cloud', 'On Premise'],
    statusContrato: ['Ativo', 'Em Renovação', 'Renovado', 'Encerrando', 'Encerrado'],
    // Evolução da Central de Informações (v0.9.0) — as 27 UFs do Brasil,
    // para o select de UF (substituindo o campo de texto livre da v0.8.0).
    ufsBrasil: [
      'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
      'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
      'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
    ],
    tiposLicenciamento: ['Alunos'],
    // Catálogo de Soluções: fusão de "Serviços Contratados" e "Soluções
    // Contratadas" pedidos separadamente — mesma estrutura, categorias
    // diferentes, cadastrável em Configurações sem alteração de código
    // (aba "Catálogo de Soluções"). Nasce vazio aqui de propósito — quem
    // popula o catálogo padrão do ecossistema Lyceum é o SeedDataService
    // (ver js/seed-data-service.js e data/seed-defaults.js), chamado em
    // `_buildFromSeed()` e em `_load()` (mesmo mecanismo nos dois casos,
    // sem duplicar e sem apagar customização — ver Seed Data, v0.9.1).
    categoriasSolucao: ['Serviço', 'Macrofuncionalidade', 'Plugin', 'Add-on'],
    catalogoSolucoes: [],
  };

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function currentMonthKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  // Usuários (preparação arquitetural pré-v0.7.0) — populados a partir dos
  // nomes reais já usados como responsavelCS/gerenteContas no seed, para que
  // a base de usuários nasça consistente com os dados existentes, sem
  // inventar pessoas que não estão na planilha original.
  const SEED_USUARIOS = [
    { nome: 'Bianca Weber', cargo: 'Responsável CS' },
    { nome: 'Letícia Beulke', cargo: 'Responsável CS' },
    { nome: 'Douglas', cargo: 'Responsável CS' },
    { nome: 'Karen Cabral', cargo: 'Gerente de Contas' },
    { nome: 'Leticia Mecatti', cargo: 'Gerente de Contas' },
    { nome: 'Fernanda Souza', cargo: 'Gerente de Contas' },
    { nome: 'Vanessa Mochi', cargo: 'Gerente de Contas' },
  ];

  function _buildUsuariosFromSeed() {
    return SEED_USUARIOS.map(u => ({
      id: Utils.uid('user'),
      nome: u.nome,
      email: null,
      cargo: u.cargo,
      ativo: true,
      avatar: null,
    }));
  }

  function _defaultInfoComercial() {
    // Evolução da Página do Cliente (v0.8.0) — estrutura default para todo
    // cliente, novo ou do seed. Vazios/nulos por padrão: nenhum dado real
    // de nome oficial, sigla, cidade, modelo, licenciamento, contrato ou
    // soluções contratadas existia na planilha original — este bloco
    // apenas garante que o campo exista (evita checagens de undefined
    // espalhadas pelas telas), pronto para ser preenchido manualmente ou,
    // no futuro, por importação (ver item 9 do pedido da sprint — modelo
    // preparado, DataSync explicitamente fora de escopo).
    return {
      nomeOficial: null,
      nomeCurto: null,
      sigla: null,
      cidade: null,
      uf: null,
      modelo: null, // 'Cloud' | 'On Premise'
      licenciamento: [], // [{ tipo: 'Alunos', quantidade: N }]
      contrato: { status: null, dataInicioVigencia: null, dataFimVigencia: null, proximaRenovacao: null, observacoes: null },
      servicosContratados: [], // ids do catalogoSolucoes, categoria 'Serviço'
      solucoesContratadas: [], // ids do catalogoSolucoes, demais categorias
    };
  }

  function _buildFromSeed() {
    const seed = window.SEED_CLIENTES || [];
    const usuarios = _buildUsuariosFromSeed();
    const clientes = seed.map(c => ({
      cadastro: Object.assign({}, _defaultInfoComercial(), c.cadastro, {
        // Preparação arquitetural pré-v0.7.0: vincula retroativamente o
        // responsável CS do seed original a um usuário cadastrado, quando
        // o nome corresponder exatamente. O campo de texto (responsavelCS)
        // não é alterado nem removido — continua sendo a fonte usada por
        // toda tela existente.
        responsavelCSId: (usuarios.find(u => u.nome === c.cadastro.responsavelCS) || {}).id || null,
      }),
      snapshots: c.snapshots || [],
      visitas: [],
      sacs: [],
      planos: [],
      anotacoes: [],
      documentos: [],
      sinaisRisco: [],
      historico: [
        {
          data: new Date().toISOString(),
          usuario: 'Sistema',
          campo: 'Importação inicial',
          valorAnterior: null,
          novoValor: 'Cliente importado da planilha "CS Lyceum – Base Estratégica da Carteira"',
        }
      ],
    }));
    return {
      clientes,
      usuarios,
      // Seed Data (v0.9.1): o config recém-criado (com catalogoSolucoes
      // vazio, ver DEFAULT_CONFIG) passa pelo SeedDataService antes de ser
      // gravado, para nascer já com o Catálogo de Soluções padrão do
      // ecossistema Lyceum — mesma chamada usada em _load() para bancos
      // já existentes (ver mais abaixo), garantindo que os dois caminhos
      // de inicialização produzam exatamente o mesmo resultado.
      config: SeedDataService.aplicarTodos(JSON.parse(JSON.stringify(DEFAULT_CONFIG))),
      meta: {
        mesAtual: currentMonthKey(),
        ultimaImportacao: new Date().toISOString(),
        historicoImportacoes: [
          { data: new Date().toISOString(), arquivo: 'CS_Lyceum_-_Base_Estratégica_da_Carteira.xlsx', registros: clientes.length, tipo: 'inicial' }
        ],
      },
      filtrosFavoritos: [],
      aliasesClientes: [],
    };
  }

  /* ---------- Estado interno (única fonte de verdade em memória) ---------- */

  let _db = null;

  const FILTROS_LEGACY_KEY = 'cslyceum_filtros_fav';

  function _load() {
    if (_db) return _db;
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        _db = JSON.parse(raw);
        // Migração leve: garante que campos novos existam mesmo em DB salvo antigo
        _db.config = Object.assign({}, DEFAULT_CONFIG, _db.config);
        // Seed Data (v0.9.1): o Object.assign acima é um merge de nível
        // superior — se _db.config.catalogoSolucoes já existir (mesmo que
        // incompleto ou customizado), ele prevalece por inteiro sobre
        // DEFAULT_CONFIG.catalogoSolucoes, e itens novos adicionados ao
        // seed padrão nunca chegariam a quem já tem banco salvo. Por isso
        // o SeedDataService roda seu próprio merge, por identidade de
        // nome, imediatamente depois — nunca duplica o que já existe,
        // nunca remove customização do usuário, apenas adiciona o que
        // ainda não existe. Roda a cada carregamento (barato: é apenas
        // uma comparação de nomes já normalizados) — não só na primeira
        // execução — para que qualquer expansão futura do seed padrão
        // (novos Plugins/Add-ons) chegue automaticamente sem precisar de
        // reset.
        _db.config = SeedDataService.aplicarTodos(_db.config);
        _persist();
        if (_db.config.pesosHealthScore) {
          const pesosValidos = Object.keys(DEFAULT_CONFIG.pesosHealthScore);
          Object.keys(_db.config.pesosHealthScore).forEach(k => {
            if (!pesosValidos.includes(k)) delete _db.config.pesosHealthScore[k];
          });
        }
        _db.meta = _db.meta || {};
        _db.clientes.forEach(c => {
          c.visitas = c.visitas || [];
          c.sacs = c.sacs || [];
          c.planos = c.planos || [];
          c.anotacoes = c.anotacoes || [];
          c.documentos = c.documentos || [];
          c.sinaisRisco = c.sinaisRisco || [];
          c.historico = c.historico || [];
          // Evolução da Página do Cliente (v0.8.0): garante que cadastros já
          // salvos recebam os novos campos sem sobrescrever nada existente —
          // Object.assign(default, cadastro atual) preserva qualquer valor
          // já preenchido, só adiciona o que faltar.
          c.cadastro = Object.assign(_defaultInfoComercial(), c.cadastro);
        });
        // Migração (Fatia 3): filtros favoritos viviam numa chave própria de
        // localStorage, separada deste blob. Se ainda não foram trazidos para
        // dentro do _db, importa o que existir na chave antiga uma única vez
        // (e a remove), para não perder filtros já salvos por quem já usava
        // o sistema antes desta fatia.
        if (!_db.filtrosFavoritos) {
          _db.filtrosFavoritos = _migrarFiltrosLegacy();
          _persist();
        }
        if (!_db.aliasesClientes) {
          _db.aliasesClientes = [];
          _persist();
        }
        if (!_db.usuarios) {
          _db.usuarios = _buildUsuariosFromSeed();
          // Vincula retroativamente os clientes já salvos que ainda não têm
          // responsavelCSId, na mesma migração — evita duas passagens.
          _db.clientes.forEach(c => {
            if (c.cadastro.responsavelCSId === undefined) {
              const usuario = _db.usuarios.find(u => u.nome === c.cadastro.responsavelCS);
              c.cadastro.responsavelCSId = usuario ? usuario.id : null;
            }
          });
          _persist();
        }
        return _db;
      }
    } catch (e) {
      console.warn('Falha ao carregar DB salvo, reconstruindo a partir da base original.', e);
    }
    _db = _buildFromSeed();
    _db.filtrosFavoritos = _migrarFiltrosLegacy();
    _persist();
    return _db;
  }

  function _migrarFiltrosLegacy() {
    try {
      const raw = localStorage.getItem(FILTROS_LEGACY_KEY);
      if (raw) {
        localStorage.removeItem(FILTROS_LEGACY_KEY);
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) { /* ignora legado corrompido, começa vazio */ }
    return [];
  }

  function _persist() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(_db));
      return true;
    } catch (e) {
      console.error('Erro ao salvar no localStorage', e);
      return false;
    }
  }

  /* ==========================================================================
     API PÚBLICA — organizada por entidade. Todas as funções são a PORTA ÚNICA
     de acesso a dados: nenhum outro módulo deve ler/gravar localStorage
     diretamente para as entidades cobertas aqui.
     ========================================================================== */

  /* ---------- Ciclo de vida / manutenção da base ---------- */

  function resetToSeed() {
    _db = _buildFromSeed();
    _persist();
    return _db;
  }

  function exportBackup() {
    _load();
    return JSON.stringify(_db, null, 2);
  }

  function importBackup(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    _db = parsed;
    _persist();
    return _db;
  }

  /* ---------- Clientes: leitura ---------- */

  function getClientes() {
    return _load().clientes;
  }

  function getClienteById(id) {
    return _load().clientes.find(c => c.cadastro.id === id) || null;
  }

  /* ---------- Clientes: escrita (cadastro) ---------- */

  function createCliente(cadastro) {
    const db = _load();
    const novo = {
      cadastro: Object.assign({ id: Utils.uid('cli'), ativo: true }, _defaultInfoComercial(), cadastro),
      snapshots: [],
      visitas: [],
      sacs: [],
      planos: [],
      anotacoes: [],
      documentos: [],
      sinaisRisco: [],
      historico: [],
    };
    db.clientes.push(novo);
    _persist();
    return novo;
  }

  function updateClienteCadastro(clienteId, patch) {
    const c = getClienteById(clienteId);
    if (!c) return null;
    Object.assign(c.cadastro, patch);
    _persist();
    return c.cadastro;
  }

  function deleteCliente(clienteId) {
    const db = _load();
    db.clientes = db.clientes.filter(c => c.cadastro.id !== clienteId);
    _persist();
    return true;
  }

  /* ---------- Clientes: histórico (auditoria) ---------- */
  // O DataService só grava a entrada de histórico que o chamador montar; decidir
  // O QUE vai para o histórico é regra de negócio e cabe ao Service de domínio
  // (ClienteService), não ao DataService.

  function appendHistorico(clienteId, entry) {
    const c = getClienteById(clienteId);
    if (!c) return null;
    c.historico.unshift(Object.assign({ data: new Date().toISOString() }, entry));
    _persist();
    return c.historico[0];
  }

  /* ---------- Clientes: snapshots mensais ---------- */

  function getSnapshot(cliente, mesKey) {
    return cliente.snapshots.find(s => s.mes === mesKey) || null;
  }

  function getUltimoSnapshot(cliente) {
    if (!cliente.snapshots.length) return null;
    return [...cliente.snapshots].sort((a, b) => a.mes.localeCompare(b.mes)).pop();
  }

  function getSnapshotAnterior(cliente, mesKey) {
    const ordenados = [...cliente.snapshots].sort((a, b) => a.mes.localeCompare(b.mes));
    const idx = ordenados.findIndex(s => s.mes === mesKey);
    if (idx <= 0) return null;
    return ordenados[idx - 1];
  }

  function upsertSnapshotFields(clienteId, mesKey, patch) {
    const c = getClienteById(clienteId);
    if (!c) return null;
    let snap = getSnapshot(c, mesKey);
    let created = false;
    if (!snap) {
      snap = { mes: mesKey };
      c.snapshots.push(snap);
      created = true;
    }
    const alteracoes = [];
    Object.keys(patch).forEach(key => {
      const anterior = snap[key];
      const novo = patch[key];
      if (anterior !== novo) {
        alteracoes.push({ campo: key, valorAnterior: anterior, novoValor: novo });
        snap[key] = novo;
      }
    });
    _persist();
    return { snap, created, alteracoes };
  }

  function getMesesDisponiveis() {
    const set = new Set();
    getClientes().forEach(c => c.snapshots.forEach(s => set.add(s.mes)));
    return Array.from(set).sort();
  }

  /* ---------- Clientes: sub-coleções (visitas, sacs, planos, anotações, documentos) ----------
     Mantidas aqui (não em Services novos) nesta fase, pois a instrução desta
     fatia foi migrar apenas o necessário para Cliente + ClienteService. Serão
     organizadas em Services próprios (VisitaService, SacService, etc.) em
     fatias futuras. */

  function addSubItem(clienteId, colecao, item) {
    const c = getClienteById(clienteId);
    if (!c) return null;
    c[colecao].unshift(item);
    _persist();
    return item;
  }

  function updateSubItem(clienteId, colecao, itemId, patch) {
    const c = getClienteById(clienteId);
    if (!c) return null;
    const item = c[colecao].find(x => x.id === itemId);
    if (!item) return null;
    Object.assign(item, patch);
    _persist();
    return item;
  }

  function deleteSubItem(clienteId, colecao, itemId) {
    const c = getClienteById(clienteId);
    if (!c) return false;
    c[colecao] = c[colecao].filter(x => x.id !== itemId);
    _persist();
    return true;
  }

  /* ---------- Configurações (Fatia 3) ---------- */

  function getConfig() {
    return _load().config;
  }

  function updateConfig(patch) {
    const db = _load();
    db.config = Object.assign({}, db.config, patch);
    _persist();
    return db.config;
  }

  /* ---------- Metadados / histórico de importações (Fatia 3) ---------- */

  function getMeta() {
    return _load().meta;
  }

  function appendImportacao(entry) {
    const db = _load();
    db.meta.historicoImportacoes = db.meta.historicoImportacoes || [];
    db.meta.historicoImportacoes.push(Object.assign({ data: new Date().toISOString() }, entry));
    db.meta.ultimaImportacao = new Date().toISOString();
    _persist();
    return db.meta;
  }

  /* ---------- Último acesso ao Feed "Meu Dia" (usado para saber o que mudou desde a última visita) ---------- */

  function getUltimoAcessoFeed() {
    return _load().meta.ultimoAcessoFeed || null;
  }

  function registrarAcessoFeed() {
    const db = _load();
    const anterior = db.meta.ultimoAcessoFeed || null;
    db.meta.ultimoAcessoFeed = new Date().toISOString();
    _persist();
    return anterior;
  }

  /* ---------- Filtros favoritos (Fatia 3) ---------- */

  function getFiltrosFavoritos() {
    return _load().filtrosFavoritos;
  }

  function addFiltroFavorito(filtro) {
    const db = _load();
    db.filtrosFavoritos = db.filtrosFavoritos || [];
    db.filtrosFavoritos.push(filtro);
    _persist();
    return db.filtrosFavoritos;
  }

  function deleteFiltroFavorito(id) {
    const db = _load();
    db.filtrosFavoritos = (db.filtrosFavoritos || []).filter(f => f.id !== id);
    _persist();
    return db.filtrosFavoritos;
  }

  /* ---------- Aliases de clientes (correção de bug de duplicação na importação) ----------
     Cada alias vincula um nome de origem (como veio de uma planilha/fonte
     externa) a um cliente já cadastrado, normalmente registrado quando o
     usuário resolve manualmente um conflito de matching. Formato de cada
     entrada: { id, nomeOrigem, nomeOrigemNormalizado, clienteId, criadoEm }. */

  function getAliasesClientes() {
    return _load().aliasesClientes;
  }

  function addAliasCliente(alias) {
    const db = _load();
    db.aliasesClientes = db.aliasesClientes || [];
    db.aliasesClientes.push(alias);
    _persist();
    return db.aliasesClientes;
  }

  function deleteAliasCliente(id) {
    const db = _load();
    db.aliasesClientes = (db.aliasesClientes || []).filter(a => a.id !== id);
    _persist();
    return db.aliasesClientes;
  }

  /* ---------- Usuários (preparação arquitetural pré-v0.7.0) ----------
     Entidade própria para representar pessoas do sistema (CS, Gerentes de
     Contas), preparando o terreno para indicadores por pessoa, produtividade
     e auditoria mais robusta. Formato: { id, nome, email, cargo, ativo, avatar }.
     `config.usuarioAtual` continua sendo uma string (nome) — é o que
     identifica "quem está logado" hoje, e não foi alterado nesta etapa (ver
     ROADMAP.md para a decisão de manter assim por ora). Esta coleção é a base
     para que campos como `responsavelCSId` no cadastro do cliente possam
     referenciar um registro real, em vez de apenas um nome em texto livre. */

  function getUsuarios() {
    return _load().usuarios;
  }

  function getUsuarioById(id) {
    return getUsuarios().find(u => u.id === id) || null;
  }

  function createUsuario(dados) {
    const db = _load();
    const novo = Object.assign({
      id: Utils.uid('user'),
      nome: '',
      email: null,
      cargo: '',
      ativo: true,
      avatar: null,
    }, dados);
    db.usuarios.push(novo);
    _persist();
    return novo;
  }

  function updateUsuario(id, patch) {
    const usuario = getUsuarioById(id);
    if (!usuario) return null;
    Object.assign(usuario, patch);
    _persist();
    return usuario;
  }

  function deleteUsuario(id) {
    const db = _load();
    db.usuarios = db.usuarios.filter(u => u.id !== id);
    _persist();
    return true;
  }

  return {
    // ciclo de vida
    resetToSeed, exportBackup, importBackup,
    // clientes
    getClientes, getClienteById, createCliente, updateClienteCadastro, deleteCliente,
    appendHistorico,
    getSnapshot, getUltimoSnapshot, getSnapshotAnterior, upsertSnapshotFields, getMesesDisponiveis,
    addSubItem, updateSubItem, deleteSubItem,
    // usuários (preparação arquitetural pré-v0.7.0)
    getUsuarios, getUsuarioById, createUsuario, updateUsuario, deleteUsuario,
    // configurações (Fatia 3)
    getConfig, updateConfig,
    // metadados / importações (Fatia 3)
    getMeta, appendImportacao,
    // último acesso ao Feed "Meu Dia"
    getUltimoAcessoFeed, registrarAcessoFeed,
    // filtros favoritos (Fatia 3)
    getFiltrosFavoritos, addFiltroFavorito, deleteFiltroFavorito,
    // aliases de clientes (correção de bug de duplicação)
    getAliasesClientes, addAliasCliente, deleteAliasCliente,
    // utilidades de data usadas por várias telas
    todayISO, currentMonthKey,
    DEFAULT_CONFIG,
  };
})();
