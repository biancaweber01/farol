/* ==========================================================================
   documento-service.js — DocumentoService
   ==========================================================================
   Regras de negócio relacionadas à sub-coleção "documentos" de um cliente
   (metadados de documentos — nome e link opcional; não há upload binário
   real, conforme decisão de produto já registrada nas telas). NUNCA acessa
   localStorage diretamente — toda persistência passa exclusivamente pelo
   DataService.

   Mesmo padrão de VisitaService/SacService/PlanoService/AnotacaoService
   (Fatia 2), aplicado à sub-coleção que havia ficado de fora daquela fatia
   por decisão deliberada de escopo.
   ========================================================================== */

const DocumentoService = (() => {

  function usuarioAtual() {
    return (typeof Storage !== 'undefined' && Storage.getConfig().usuarioAtual) || 'Usuário';
  }

  function listarPorCliente(cliente) {
    return cliente.documentos || [];
  }

  function criar(clienteId, dadosDocumento, usuario) {
    const novo = Object.assign({
      id: Utils.uid('doc'),
      adicionadoEm: new Date().toISOString(),
      adicionadoPor: usuario || usuarioAtual(),
    }, dadosDocumento);
    return DataService.addSubItem(clienteId, 'documentos', novo);
  }

  function remover(clienteId, documentoId) {
    return DataService.deleteSubItem(clienteId, 'documentos', documentoId);
  }

  return { listarPorCliente, criar, remover };
})();
