/* ==========================================================================
   usuario-service.js — UsuarioService
   ==========================================================================
   Regras de negócio da entidade Usuário (pessoas do sistema: CS, Gerentes
   de Contas). Preparação arquitetural registrada na revisão pré-v0.7.0:
   antes desta versão, "quem é o responsável CS" ou "quem é o gerente de
   contas" de um cliente era apenas uma string livre no cadastro
   (`responsavelCS`, `gerenteContas`), sem vínculo a nenhum registro.

   UsuarioService NUNCA acessa localStorage diretamente — toda persistência
   passa exclusivamente pelo DataService, seguindo o mesmo padrão de
   ClienteService/RiscoService/etc.

   ==========================================================================
   O QUE MUDOU E O QUE NÃO MUDOU NESTA ETAPA
   ==========================================================================
   - Mudou: existe agora uma coleção real de usuários (`DataService.getUsuarios()`),
     populada a partir dos nomes já usados como responsavelCS/gerenteContas
     no seed original, e um novo campo opcional `responsavelCSId` foi
     adicionado ao cadastro do cliente (ver ClienteService), referenciando
     um registro desta coleção.
   - NÃO mudou: `cadastro.responsavelCS` (string) continua existindo e
     sendo a fonte que toda tela já usa para exibir o nome — nenhuma tela
     foi alterada. `config.usuarioAtual` (string, "quem está logado")
     também não foi alterado — é uma decisão deliberada, documentada no
     ROADMAP, para não misturar "sessão atual" com "cadastro de pessoas"
     nesta etapa preparatória.
   - `responsavelCSId` é preenchido automaticamente quando o nome em
     `responsavelCS` corresponde a um usuário cadastrado (ver
     `vincularUsuarioPorNome`), mas o campo de texto livre nunca é removido
     — a interface continua exibindo apenas o nome, como pedido.
   ========================================================================== */

const UsuarioService = (() => {

  function listar() {
    return DataService.getUsuarios();
  }

  function listarAtivos() {
    return listar().filter(u => u.ativo);
  }

  function obterPorId(id) {
    if (!id) return null;
    return DataService.getUsuarioById(id);
  }

  /**
   * Encontra um usuário cadastrado cujo nome bate exatamente com o texto
   * informado. Usado para vincular `responsavelCSId`/`gerenteContasId` a
   * partir do nome já existente no cadastro do cliente, sem exigir que
   * nenhuma tela seja alterada para isso.
   *
   * Nota de limitação (documentada, não corrigida nesta etapa): esta busca
   * é por igualdade exata de string, não usa MatchingService (fuzzy) como
   * o cadastro de Cliente usa — o volume de usuários é pequeno e cadastrado
   * manualmente, então o mesmo risco de divergência de grafia que afetava
   * nomes de cliente importados de planilha não se aplica aqui do mesmo
   * jeito. Se no futuro usuários também vierem de importação/sincronização
   * externa, vale reavaliar.
   */
  function encontrarPorNome(nome) {
    if (!nome) return null;
    return listar().find(u => u.nome === nome) || null;
  }

  function criar(dados) {
    const erros = validar(dados);
    if (erros.length) return { sucesso: false, erros };
    const novo = DataService.createUsuario(dados);
    return { sucesso: true, usuario: novo };
  }

  function atualizar(id, patch) {
    const atualizado = DataService.updateUsuario(id, patch);
    return { sucesso: !!atualizado, usuario: atualizado };
  }

  function remover(id) {
    return DataService.deleteUsuario(id);
  }

  function validar(dados) {
    const erros = [];
    if (!dados.nome || !dados.nome.trim()) erros.push('Nome é obrigatório.');
    if (!dados.cargo || !dados.cargo.trim()) erros.push('Cargo é obrigatório.');
    return erros;
  }

  return {
    listar, listarAtivos, obterPorId, encontrarPorNome,
    criar, atualizar, remover, validar,
  };
})();
