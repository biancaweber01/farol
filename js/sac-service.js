/* ==========================================================================
   sac-service.js — SacService
   ==========================================================================
   Regras de negócio relacionadas à sub-coleção "sacs" de um cliente.
   NUNCA acessa localStorage diretamente — toda persistência passa
   exclusivamente pelo DataService.

   Regras de negócio que vivem aqui (não no DataService):
   - Geração do número do SAC (formato "SAC-NNNN-AAAA").
   - Toda abertura de SAC gera uma entrada de histórico do cliente.
   - Toda mudança de status gera uma entrada de histórico própria.
   ========================================================================== */

const SacService = (() => {

  function usuarioAtual() {
    return (typeof Storage !== 'undefined' && Storage.getConfig().usuarioAtual) || 'Usuário';
  }

  function listarPorCliente(cliente) {
    return cliente.sacs || [];
  }

  function gerarNumero(cliente) {
    return 'SAC-' + String(1000 + cliente.sacs.length + Math.floor(Math.random() * 90)).slice(-4) + '-' + new Date().getFullYear();
  }

  function criar(clienteId, dadosSac, usuario) {
    const cliente = DataService.getClienteById(clienteId);
    if (!cliente) return null;

    const novo = Object.assign({
      id: Utils.uid('sac'),
      numero: gerarNumero(cliente),
      criadoEm: new Date().toISOString(),
      status: 'Aberto',
    }, dadosSac);

    DataService.addSubItem(clienteId, 'sacs', novo);
    DataService.appendHistorico(clienteId, {
      usuario: usuario || usuarioAtual(),
      campo: 'SAC aberto',
      valorAnterior: null,
      novoValor: `${novo.numero} — ${novo.titulo}`,
    });
    return novo;
  }

  function atualizar(clienteId, sacId, patch, usuario) {
    const cliente = DataService.getClienteById(clienteId);
    const sacAtual = cliente ? cliente.sacs.find(x => x.id === sacId) : null;

    if (sacAtual && patch.status && patch.status !== sacAtual.status) {
      DataService.appendHistorico(clienteId, {
        usuario: usuario || usuarioAtual(),
        campo: `SAC ${sacAtual.numero} — status`,
        valorAnterior: sacAtual.status,
        novoValor: patch.status,
      });
    }
    return DataService.updateSubItem(clienteId, 'sacs', sacId, patch);
  }

  function remover(clienteId, sacId) {
    return DataService.deleteSubItem(clienteId, 'sacs', sacId);
  }

  return { listarPorCliente, criar, atualizar, remover };
})();
