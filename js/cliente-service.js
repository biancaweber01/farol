/* ==========================================================================
   cliente-service.js — ClienteService
   ==========================================================================
   Regras de negócio relacionadas à entidade Cliente. Este módulo é a única
   porta de entrada para telas que precisam ler ou alterar clientes,
   cadastro, snapshots mensais e a auditoria (histórico) desses dados.

   ClienteService NUNCA acessa localStorage diretamente — toda persistência
   passa exclusivamente pelo DataService. Isso é o que permite, no futuro,
   trocar a implementação interna do DataService por uma API REST sem que
   este arquivo (ou qualquer tela) precise ser alterado.

   O que é regra de negócio (fica aqui) vs. o que é acesso a dados (fica no
   DataService):
   - "Registrar no histórico quando um campo do cadastro muda" → regra de
     negócio → ClienteService decide QUANDO e O QUE registrar, DataService
     só grava a entrada pronta.
   - "Calcular valorAnual a partir de valorMensal" → regra de negócio →
     ClienteService.
   - "Onde os clientes ficam guardados" → acesso a dados → DataService.
   ========================================================================== */

const ClienteService = (() => {

  function usuarioAtual() {
    // Nesta fase, config/usuário ainda são servidos pelo módulo Storage
    // (fora do escopo desta fatia). ClienteService só lê o nome do usuário
    // para compor entradas de histórico — não grava nada em Storage.
    return (typeof Storage !== 'undefined' && Storage.getConfig().usuarioAtual) || 'Usuário';
  }

  /* ---------- Leitura ---------- */

  function listar() {
    return DataService.getClientes();
  }

  function listarAtivos() {
    return DataService.getClientes().filter(c => c.cadastro.ativo);
  }

  function obterPorId(id) {
    return DataService.getClienteById(id);
  }

  /* ---------- Criação ---------- */

  function criar(dadosCadastro, usuario) {
    const valorMensal = dadosCadastro.valorMensal || 0;
    const payload = Object.assign({
      valorAnual: valorMensal * 12,
      produto: dadosCadastro.produto || 'Lyceum',
      responsavelCS: dadosCadastro.responsavelCS || 'A definir',
    }, dadosCadastro, { valorMensal });
    // Garante valorAnual coerente mesmo se o chamador não informar
    payload.valorAnual = valorMensal * 12;
    // Preparação arquitetural pré-v0.7.0: se o nome em responsavelCS
    // corresponder a um usuário cadastrado, vincula responsavelCSId
    // automaticamente. O campo de texto (responsavelCS) continua sendo a
    // fonte usada por toda tela existente — isso só adiciona a referência,
    // nunca a substitui.
    payload.responsavelCSId = vincularUsuarioPorNome(payload.responsavelCS);

    const novo = DataService.createCliente(payload);
    DataService.appendHistorico(novo.cadastro.id, {
      usuario: usuario || usuarioAtual(),
      campo: 'Cliente criado',
      valorAnterior: null,
      novoValor: novo.cadastro.nome,
    });
    return novo;
  }

  function remover(clienteId) {
    return DataService.deleteCliente(clienteId);
  }

  /* ---------- Atualização de cadastro (com auditoria automática) ---------- */

  function atualizarCadastro(clienteId, patch, usuario) {
    const cliente = DataService.getClienteById(clienteId);
    if (!cliente) return null;

    // Se o valor mensal está sendo alterado e o chamador não recalculou o
    // valor anual explicitamente, recalcula aqui — é regra de negócio do
    // cliente (12 meses), não algo que o DataService deva saber.
    const finalPatch = Object.assign({}, patch);
    if (finalPatch.valorMensal !== undefined && finalPatch.valorAnual === undefined) {
      finalPatch.valorAnual = finalPatch.valorMensal * 12;
    }
    // Preparação arquitetural pré-v0.7.0: mesma lógica de vínculo automático
    // usada em criar() — se responsavelCS estiver sendo alterado, tenta
    // vincular ao usuário correspondente. Não afeta nenhum outro campo.
    if (finalPatch.responsavelCS !== undefined && finalPatch.responsavelCSId === undefined) {
      finalPatch.responsavelCSId = vincularUsuarioPorNome(finalPatch.responsavelCS);
    }

    // Audita cada campo que efetivamente mudou, campo a campo — preserva o
    // comportamento já existente antes desta refatoração.
    Object.keys(finalPatch).forEach(key => {
      const anterior = cliente.cadastro[key];
      const novo = finalPatch[key];
      if (anterior !== novo) {
        DataService.appendHistorico(clienteId, {
          usuario: usuario || usuarioAtual(),
          campo: key,
          valorAnterior: anterior,
          novoValor: novo,
        });
      }
    });

    return DataService.updateClienteCadastro(clienteId, finalPatch);
  }

  /* ---------- Preparação arquitetural pré-v0.7.0: vínculo com Usuário ----------
     Resolve o nome em texto livre (responsavelCS) para o id de um usuário
     cadastrado, quando existir correspondência exata. Se não houver
     (usuário ainda não cadastrado, ou valor "A definir"), devolve null —
     o campo de texto continua sendo a única fonte usada pela interface
     nesse caso, sem nenhuma quebra de comportamento. */

  function vincularUsuarioPorNome(nome) {
    if (typeof UsuarioService === 'undefined') return null;
    const usuario = UsuarioService.encontrarPorNome(nome);
    return usuario ? usuario.id : null;
  }

  /* ---------- Snapshots mensais (com auditoria automática) ---------- */

  function obterSnapshot(cliente, mesKey) {
    return DataService.getSnapshot(cliente, mesKey);
  }

  function obterUltimoSnapshot(cliente) {
    return DataService.getUltimoSnapshot(cliente);
  }

  function obterSnapshotAnterior(cliente, mesKey) {
    return DataService.getSnapshotAnterior(cliente, mesKey);
  }

  function listarMesesDisponiveis() {
    return DataService.getMesesDisponiveis();
  }

  function atualizarSnapshot(clienteId, mesKey, patch, usuario) {
    const { snap, created, alteracoes } = DataService.upsertSnapshotFields(clienteId, mesKey, patch) || {};
    if (!snap) return null;

    if (created) {
      DataService.appendHistorico(clienteId, {
        usuario: usuario || usuarioAtual(),
        campo: `Snapshot ${Utils.monthLabel(mesKey)}`,
        valorAnterior: null,
        novoValor: 'criado',
      });
    }
    alteracoes.forEach(({ campo, valorAnterior, novoValor }) => {
      DataService.appendHistorico(clienteId, {
        usuario: usuario || usuarioAtual(),
        campo: `${campo} (${Utils.monthLabel(mesKey)})`,
        valorAnterior,
        novoValor,
      });
    });

    return snap;
  }

  return {
    listar, listarAtivos, obterPorId,
    criar, remover, atualizarCadastro,
    obterSnapshot, obterUltimoSnapshot, obterSnapshotAnterior, listarMesesDisponiveis, atualizarSnapshot,
  };
})();
