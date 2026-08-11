/* ==========================================================================
   alias-service.js — AliasService
   ==========================================================================
   Regras de negócio dos aliases de cliente: vínculos entre um nome de
   origem (como veio de uma planilha ou outra fonte externa) e um cliente
   já cadastrado no sistema. Todo alias nasce de uma decisão humana — o
   usuário resolvendo manualmente um conflito de matching na importação —
   e existe para que essa mesma decisão nunca precise ser tomada de novo.

   Exemplos reais que motivaram este serviço:
     "CPV" → cliente "CPV Educacional"
     "FURB" → cliente "Fundação Universidade Regional de Blumenau"
     "Beneficência Portuguesa" → cliente "BENEFICENCIA PORTUGUESA"

   AliasService NUNCA acessa localStorage diretamente — toda persistência
   passa exclusivamente pelo DataService. Consumido pelo MatchingService
   (que só lê aliases, nunca grava) e pelo Importador (que grava aliases
   quando o usuário resolve um conflito na tela de revisão).
   ========================================================================== */

const AliasService = (() => {

  function listar() {
    return DataService.getAliasesClientes();
  }

  /**
   * Registra que "nomeOrigem" (como apareceu numa planilha importada)
   * deve sempre ser tratado como o cliente indicado por clienteId, em
   * qualquer importação futura.
   */
  function registrar(nomeOrigem, clienteId) {
    const nomeOrigemNormalizado = Utils.normalizarNome(nomeOrigem);
    if (!nomeOrigemNormalizado || !clienteId) return null;

    // Evita duplicar o mesmo alias se o usuário resolver o mesmo conflito
    // mais de uma vez (ex: reimportou o mesmo arquivo por engano).
    const existentes = listar();
    const jaExiste = existentes.find(a => a.nomeOrigemNormalizado === nomeOrigemNormalizado);
    if (jaExiste) {
      if (jaExiste.clienteId === clienteId) return jaExiste; // já apontava para o mesmo cliente
      remover(jaExiste.id); // usuário mudou de ideia sobre este vínculo — substitui
    }

    const novo = {
      id: Utils.uid('alias'),
      nomeOrigem,
      nomeOrigemNormalizado,
      clienteId,
      criadoEm: new Date().toISOString(),
    };
    DataService.addAliasCliente(novo);
    return novo;
  }

  function remover(id) {
    return DataService.deleteAliasCliente(id);
  }

  function listarPorCliente(clienteId) {
    return listar().filter(a => a.clienteId === clienteId);
  }

  return { listar, registrar, remover, listarPorCliente };
})();
