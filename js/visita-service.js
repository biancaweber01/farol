/* ==========================================================================
   visita-service.js — VisitaService
   ==========================================================================
   Regras de negócio relacionadas à sub-coleção "visitas" de um cliente.
   Assim como o ClienteService, este módulo NUNCA acessa localStorage
   diretamente — toda persistência passa exclusivamente pelo DataService.

   O que é regra de negócio (fica aqui) vs. acesso a dados (DataService):
   - "Toda visita registrada gera uma entrada de histórico do cliente" →
     regra de negócio → VisitaService decide isso, DataService só grava.
   - "Onde a visita fica guardada dentro do cliente" → DataService.
   ========================================================================== */

const VisitaService = (() => {

  function usuarioAtual() {
    return (typeof Storage !== 'undefined' && Storage.getConfig().usuarioAtual) || 'Usuário';
  }

  function listarPorCliente(cliente) {
    return cliente.visitas || [];
  }

  function criar(clienteId, dadosVisita, usuario) {
    const nova = Object.assign({
      id: Utils.uid('vis'),
      criadoEm: new Date().toISOString(),
    }, dadosVisita);

    const resultado = DataService.addSubItem(clienteId, 'visitas', nova);
    if (!resultado) return null;

    DataService.appendHistorico(clienteId, {
      usuario: usuario || usuarioAtual(),
      campo: 'Visita registrada',
      valorAnterior: null,
      novoValor: `${nova.tipo || 'Visita'} em ${Utils.formatDate(nova.data)}`,
    });
    return nova;
  }

  function atualizar(clienteId, visitaId, patch) {
    return DataService.updateSubItem(clienteId, 'visitas', visitaId, patch);
  }

  function remover(clienteId, visitaId) {
    return DataService.deleteSubItem(clienteId, 'visitas', visitaId);
  }

  return { listarPorCliente, criar, atualizar, remover };
})();
