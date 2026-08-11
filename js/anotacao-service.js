/* ==========================================================================
   anotacao-service.js — AnotacaoService
   ==========================================================================
   Regras de negócio relacionadas à sub-coleção "anotacoes" de um cliente.
   NUNCA acessa localStorage diretamente — toda persistência passa
   exclusivamente pelo DataService.

   Nota: anotações não geram entrada de histórico próprio hoje (não geravam
   antes desta refatoração também) — o registro da anotação em si já é o
   rastro. Mantido assim para preservar o comportamento exato anterior.
   ========================================================================== */

const AnotacaoService = (() => {

  function usuarioAtual() {
    return (typeof Storage !== 'undefined' && Storage.getConfig().usuarioAtual) || 'Usuário';
  }

  function listarPorCliente(cliente) {
    return cliente.anotacoes || [];
  }

  function criar(clienteId, dadosAnotacao, usuario) {
    const nova = Object.assign({
      id: Utils.uid('nota'),
      data: new Date().toISOString(),
      autor: usuario || usuarioAtual(),
    }, dadosAnotacao);
    return DataService.addSubItem(clienteId, 'anotacoes', nova);
  }

  function remover(clienteId, anotacaoId) {
    return DataService.deleteSubItem(clienteId, 'anotacoes', anotacaoId);
  }

  return { listarPorCliente, criar, remover };
})();
