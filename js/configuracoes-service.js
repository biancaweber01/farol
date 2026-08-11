/* ==========================================================================
   configuracoes-service.js — ConfiguracoesService
   ==========================================================================
   Regras de negócio relacionadas a Configurações (pesos do Health Score,
   domínios editáveis como farois/riscos/segmentos), metadados do sistema
   (histórico de importações) e filtros favoritos da Visão da Carteira.

   ConfiguracoesService NUNCA acessa localStorage diretamente — toda
   persistência passa exclusivamente pelo DataService.

   O que é regra de negócio (fica aqui) vs. acesso a dados (DataService):
   - "Gerar um id para um novo filtro favorito" → regra de negócio →
     ConfiguracoesService.
   - "Onde config/meta/filtros ficam guardados" → acesso a dados →
     DataService.
   ========================================================================== */

const ConfiguracoesService = (() => {

  /* ---------- Configurações ---------- */

  function obterConfig() {
    return DataService.getConfig();
  }

  function atualizarConfig(patch) {
    return DataService.updateConfig(patch);
  }

  function restaurarPesosPadrao() {
    return DataService.updateConfig({
      pesosHealthScore: JSON.parse(JSON.stringify(DataService.DEFAULT_CONFIG.pesosHealthScore)),
    });
  }

  /* ---------- Metadados / histórico de importações ---------- */

  function obterMeta() {
    return DataService.getMeta();
  }

  function registrarImportacao(entry) {
    return DataService.appendImportacao(entry);
  }

  /* ---------- Filtros favoritos ---------- */

  function listarFiltrosFavoritos() {
    return DataService.getFiltrosFavoritos();
  }

  function salvarFiltroFavorito(nome, filtro) {
    const novo = { id: Utils.uid('filtro'), nome, filtro, criadoEm: new Date().toISOString() };
    return DataService.addFiltroFavorito(novo);
  }

  function removerFiltroFavorito(id) {
    return DataService.deleteFiltroFavorito(id);
  }

  /* ---------- Backup / reset (mantidos aqui por serem operações de sistema, não de cliente) ---------- */

  function exportarBackup() {
    return DataService.exportBackup();
  }

  function importarBackup(jsonStr) {
    return DataService.importBackup(jsonStr);
  }

  function restaurarDadosOriginais() {
    return DataService.resetToSeed();
  }

  return {
    obterConfig, atualizarConfig, restaurarPesosPadrao,
    obterMeta, registrarImportacao,
    listarFiltrosFavoritos, salvarFiltroFavorito, removerFiltroFavorito,
    exportarBackup, importarBackup, restaurarDadosOriginais,
  };
})();
