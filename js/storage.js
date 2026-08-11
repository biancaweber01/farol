/* ==========================================================================
   storage.js — Camada de compatibilidade
   ==========================================================================
   FATIA 1 (concluída): tudo que é CLIENTE (cadastro, snapshots, histórico)
   passou a ser servido por ClienteService/DataService por baixo desta
   fachada, preservando os mesmos nomes de função para os módulos de tela.

   FATIA 2 (concluída): as sub-coleções Visita, SAC, Plano e Anotação
   passaram a ser servidas por VisitaService, SacService, PlanoService e
   AnotacaoService, respectivamente.

   FATIA 3 (esta versão): Documentos passou a ser servido por
   DocumentoService (fechando todas as sub-coleções do cliente). Config,
   meta (histórico de importações) e filtros favoritos passaram a ser
   servidos por ConfiguracoesService, que por sua vez consome
   exclusivamente o DataService — o acesso direto a localStorage que
   existia aqui para esses três foi removido.

   A partir desta fatia, Storage NÃO ACESSA localStorage em nenhum ponto.
   É puramente uma fachada de compatibilidade por cima dos Services de
   domínio, preservando os mesmos nomes de função de sempre para que
   nenhum dos 13 módulos de tela precise ser alterado.
   ========================================================================== */

const Storage = (() => {

  const DEFAULT_CONFIG = DataService.DEFAULT_CONFIG;

  function todayISO() {
    return DataService.todayISO();
  }

  function currentMonthKey() {
    return DataService.currentMonthKey();
  }

  /* ---------- Configurações: delega ao ConfiguracoesService (Fatia 3) ---------- */

  function getConfig() {
    return ConfiguracoesService.obterConfig();
  }

  function updateConfig(patch) {
    return ConfiguracoesService.atualizarConfig(patch);
  }

  /* ---------- Metadados / histórico de importações: delega ao ConfiguracoesService (Fatia 3) ---------- */

  function getMeta() {
    return ConfiguracoesService.obterMeta();
  }

  function registrarImportacao(entry) {
    return ConfiguracoesService.registrarImportacao(entry);
  }

  /* ---------- Último acesso ao Feed "Meu Dia": delega direto ao DataService ----------
     Não passa por ConfiguracoesService porque não é config/meta de
     importação — é um dado de infraestrutura próprio do FeedService,
     sem regra de negócio adicional além de ler/gravar. */

  function getUltimoAcessoFeed() {
    return DataService.getUltimoAcessoFeed();
  }

  function registrarAcessoFeed() {
    return DataService.registrarAcessoFeed();
  }

  /* ---------- Backup / reset: delega ao ConfiguracoesService (Fatia 3) ---------- */

  function resetToSeed() {
    return ConfiguracoesService.restaurarDadosOriginais();
  }

  function exportBackup() {
    return ConfiguracoesService.exportarBackup();
  }

  function importBackup(jsonStr) {
    return ConfiguracoesService.importarBackup(jsonStr);
  }

  function load() {
    // Mantido por compatibilidade: alguns pontos antigos chamavam
    // Storage.load() só para garantir que a base estava inicializada.
    // getConfig()/getMeta() já disparam a inicialização via
    // ConfiguracoesService → DataService, então não é preciso mais
    // chamar DataService.getClientes() separadamente aqui.
    return { clientes: getClientes(), config: getConfig(), meta: getMeta() };
  }

  function save() {
    // Mantido por compatibilidade — quem grava de fato agora é o
    // DataService (para clientes) ou as funções de config/meta acima.
    // Chamadas antigas a Storage.save() sem uma alteração real não têm
    // mais efeito prático, mas seguem seguras (no-op).
    return true;
  }

  /* ---------- Clientes: delega ao ClienteService (regra) / DataService (dados) ---------- */

  function getClientes() {
    return ClienteService.listar();
  }

  function getClienteById(id) {
    return ClienteService.obterPorId(id);
  }

  function addCliente(cadastro, usuario) {
    return ClienteService.criar(cadastro, usuario);
  }

  function removeCliente(clienteId) {
    return ClienteService.remover(clienteId);
  }

  function updateCadastro(clienteId, patch, usuario) {
    return ClienteService.atualizarCadastro(clienteId, patch, usuario);
  }

  /* ---------- Histórico (auditoria): delega ao DataService ---------- */

  function registrarHistorico(clienteId, campo, valorAnterior, novoValor, usuario) {
    return DataService.appendHistorico(clienteId, {
      usuario: usuario || getConfig().usuarioAtual,
      campo, valorAnterior, novoValor,
    });
  }

  /* ---------- Snapshots mensais: delega ao ClienteService (regra) / DataService (dados) ---------- */

  function getSnapshot(cliente, mesKey) {
    return ClienteService.obterSnapshot(cliente, mesKey);
  }

  function getUltimoSnapshot(cliente) {
    return ClienteService.obterUltimoSnapshot(cliente);
  }

  function getSnapshotAnterior(cliente, mesKey) {
    return ClienteService.obterSnapshotAnterior(cliente, mesKey);
  }

  function upsertSnapshot(clienteId, mesKey, patch, usuario) {
    return ClienteService.atualizarSnapshot(clienteId, mesKey, patch, usuario);
  }

  function getMesesDisponiveis() {
    return ClienteService.listarMesesDisponiveis();
  }

  /* ---------- Visitas: delega ao VisitaService (Fatia 2) ---------- */

  function addVisita(clienteId, visita, usuario) {
    return VisitaService.criar(clienteId, visita, usuario);
  }

  function updateVisita(clienteId, visitaId, patch) {
    return VisitaService.atualizar(clienteId, visitaId, patch);
  }

  function deleteVisita(clienteId, visitaId) {
    return VisitaService.remover(clienteId, visitaId);
  }

  /* ---------- SACs: delega ao SacService (Fatia 2) ---------- */

  function addSac(clienteId, sac, usuario) {
    return SacService.criar(clienteId, sac, usuario);
  }

  function updateSac(clienteId, sacId, patch, usuario) {
    return SacService.atualizar(clienteId, sacId, patch, usuario);
  }

  function deleteSac(clienteId, sacId) {
    return SacService.remover(clienteId, sacId);
  }

  /* ---------- Planos de Ação: delega ao PlanoService (Fatia 2) ---------- */

  function addPlano(clienteId, plano, usuario) {
    return PlanoService.criar(clienteId, plano, usuario);
  }

  function updatePlano(clienteId, planoId, patch, usuario) {
    return PlanoService.atualizar(clienteId, planoId, patch, usuario);
  }

  function addComentarioPlano(clienteId, planoId, texto, usuario) {
    return PlanoService.adicionarComentario(clienteId, planoId, texto, usuario);
  }

  function deletePlano(clienteId, planoId) {
    return PlanoService.remover(clienteId, planoId);
  }

  function atualizarTopicosPlano(clienteId, planoId, topicos, usuario) {
    return PlanoService.atualizarTopicos(clienteId, planoId, topicos, usuario);
  }

  /* ---------- Anotações: delega ao AnotacaoService (Fatia 2) ---------- */

  function addAnotacao(clienteId, anotacao, usuario) {
    return AnotacaoService.criar(clienteId, anotacao, usuario);
  }

  function deleteAnotacao(clienteId, anotacaoId) {
    return AnotacaoService.remover(clienteId, anotacaoId);
  }

  /* ---------- Documentos: delega ao DocumentoService (Fatia 3) ---------- */

  function addDocumento(clienteId, doc, usuario) {
    return DocumentoService.criar(clienteId, doc, usuario);
  }

  function deleteDocumento(clienteId, docId) {
    return DocumentoService.remover(clienteId, docId);
  }

  /* ---------- Filtros favoritos: delega ao ConfiguracoesService (Fatia 3) ---------- */

  function getFiltrosFavoritos() {
    return ConfiguracoesService.listarFiltrosFavoritos();
  }

  function salvarFiltroFavorito(nome, filtro) {
    return ConfiguracoesService.salvarFiltroFavorito(nome, filtro);
  }

  function removerFiltroFavorito(id) {
    return ConfiguracoesService.removerFiltroFavorito(id);
  }

  return {
    load, save, resetToSeed, exportBackup, importBackup,
    getClientes, getClienteById, getConfig, getMeta, updateConfig, registrarImportacao,
    getUltimoAcessoFeed, registrarAcessoFeed,
    registrarHistorico, updateCadastro,
    getSnapshot, getUltimoSnapshot, getSnapshotAnterior, upsertSnapshot, getMesesDisponiveis,
    addVisita, updateVisita, deleteVisita,
    addSac, updateSac, deleteSac,
    addPlano, updatePlano, addComentarioPlano, deletePlano, atualizarTopicosPlano,
    addAnotacao, deleteAnotacao,
    addDocumento, deleteDocumento,
    getFiltrosFavoritos, salvarFiltroFavorito, removerFiltroFavorito,
    addCliente, removeCliente,
    todayISO, currentMonthKey,
    DEFAULT_CONFIG,
  };
})();
