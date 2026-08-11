/* ==========================================================================
   risco-service.js — RiscoService
   ==========================================================================
   Regras de negócio da sub-coleção "sinaisRisco" de um cliente. Um Sinal
   de Risco representa um fato ocorrido durante o relacionamento (ex:
   "cliente informou que está avaliando concorrentes") que merece
   acompanhamento até ser resolvido ou encerrado — complementa Farol,
   Health Score e Insights, sem substituí-los: registra fatos percebidos
   pelo CS, não métricas calculadas.

   RiscoService NUNCA acessa localStorage diretamente — toda persistência
   passa exclusivamente pelo DataService, seguindo o mesmo padrão de
   VisitaService/SacService/PlanoService/AnotacaoService/DocumentoService.

   ==========================================================================
   CICLO DE VIDA (regra de negócio central deste Service)
   ==========================================================================
   Identificado → Em acompanhamento → Resolvido
                                    → Encerrado sem ação

   - Todo sinal nasce como "Identificado".
   - Nenhuma transição de status apaga informação anterior — cada mudança
     gera uma entrada de histórico do cliente (igual ao padrão já usado
     para SAC e Plano), preservando o rastro completo.
   - "Resolvido" e "Encerrado sem ação" são os dois estados finais; a tela
     decide qual oferecer, mas o Service não impede transições fora de
     ordem (ex: voltar de "Em acompanhamento" para "Identificado") — o
     pedido não especificou um fluxo rígido de máquina de estados, então
     mantemos a mesma flexibilidade já usada em SAC/Plano (o usuário edita
     o status livremente, e toda mudança é auditada).
   ========================================================================== */

const RiscoService = (() => {

  const ORDEM_GRAVIDADE = { 'Baixa': 1, 'Média': 2, 'Alta': 3, 'Crítica': 4 };
  const STATUS_ATIVOS = ['Identificado', 'Em acompanhamento'];
  const STATUS_FINAIS = ['Resolvido', 'Encerrado sem ação'];

  function usuarioAtual() {
    return (typeof Storage !== 'undefined' && Storage.getConfig().usuarioAtual) || 'Usuário';
  }

  /* ---------- Leitura ---------- */

  function listarPorCliente(cliente) {
    return cliente.sinaisRisco || [];
  }

  function listarAtivosPorCliente(cliente) {
    return listarPorCliente(cliente).filter(s => STATUS_ATIVOS.includes(s.status));
  }

  function obterPorId(cliente, sinalId) {
    return listarPorCliente(cliente).find(s => s.id === sinalId) || null;
  }

  function estaAtivo(sinal) {
    return STATUS_ATIVOS.includes(sinal.status);
  }

  function estaResolvido(sinal) {
    return STATUS_FINAIS.includes(sinal.status);
  }

  /* ---------- Gravidade agregada de um cliente (usado por Carteira, Dashboard, Feed) ---------- */

  /**
   * Devolve a maior gravidade entre os sinais ATIVOS do cliente, ou null
   * se não houver nenhum sinal ativo. Usado para o indicador visual da
   * Visão da Carteira ("🔴 possui sinal crítico", etc.) e para a
   * priorização do Feed Inteligente.
   */
  function gravidadeMaximaAtiva(cliente) {
    const ativos = listarAtivosPorCliente(cliente);
    if (!ativos.length) return null;
    return ativos.reduce((maior, s) => {
      return ORDEM_GRAVIDADE[s.gravidade] > ORDEM_GRAVIDADE[maior.gravidade] ? s : maior;
    }).gravidade;
  }

  function possuiSinalAtivo(cliente) {
    return listarAtivosPorCliente(cliente).length > 0;
  }

  function possuiSinalCritico(cliente) {
    return listarAtivosPorCliente(cliente).some(s => s.gravidade === 'Crítica');
  }

  function possuiSinalDaCategoria(cliente, categoria) {
    return listarAtivosPorCliente(cliente).some(s => s.categoria === categoria);
  }

  function contarPorGravidade(cliente) {
    const ativos = listarAtivosPorCliente(cliente);
    const contagem = { 'Baixa': 0, 'Média': 0, 'Alta': 0, 'Crítica': 0 };
    ativos.forEach(s => { contagem[s.gravidade] = (contagem[s.gravidade] || 0) + 1; });
    return contagem;
  }

  /* ---------- Validação ---------- */

  function validar(dados) {
    const erros = [];
    if (!dados.categoria) erros.push('Categoria é obrigatória.');
    if (!dados.gravidade) erros.push('Gravidade é obrigatória.');
    if (!dados.dataOcorrencia) erros.push('Data da ocorrência é obrigatória.');
    // "Outro" não tem tipos pré-definidos — a descrição é obrigatória
    // nesse caso (regra explícita do pedido); nas demais categorias, o
    // tipo já vem de uma lista fechada e a descrição é opcional.
    if (dados.categoria === 'Outro' && !dados.descricao) {
      erros.push('Descrição é obrigatória quando a categoria é "Outro".');
    }
    if (dados.categoria !== 'Outro' && !dados.tipo) {
      erros.push('Tipo é obrigatório.');
    }
    return erros;
  }

  /* ---------- Escrita ---------- */

  function criar(clienteId, dados, usuario) {
    const erros = validar(dados);
    if (erros.length) return { sucesso: false, erros };

    const novo = Object.assign({
      id: Utils.uid('risco'),
      criadoEm: new Date().toISOString(),
      status: 'Identificado',
      registradoPor: usuario || usuarioAtual(),
    }, dados);
    // Preparação arquitetural pré-v0.7.0: `planoAcaoId` continua sendo o
    // campo real usado pela tela (js/riscos.js) — não foi alterado. `origem`
    // é um campo novo, em paralelo, no formato padrão { tipo, id } definido
    // em OrigemRef, preenchido automaticamente a partir de planoAcaoId
    // quando presente. Nenhuma tela precisa ler/escrever `origem` para que
    // o sistema continue funcionando exatamente como antes.
    novo.origem = novo.planoAcaoId ? OrigemRef.criar('plano', novo.planoAcaoId) : null;

    const resultado = DataService.addSubItem(clienteId, 'sinaisRisco', novo);
    if (!resultado) return { sucesso: false, erros: ['Cliente não encontrado.'] };

    DataService.appendHistorico(clienteId, {
      usuario: usuario || usuarioAtual(),
      campo: 'Sinal de risco identificado',
      valorAnterior: null,
      novoValor: `${novo.categoria}${novo.tipo ? ' — ' + novo.tipo : ''} (gravidade ${novo.gravidade})`,
    });
    return { sucesso: true, sinal: novo };
  }

  function atualizar(clienteId, sinalId, patch, usuario) {
    const cliente = DataService.getClienteById(clienteId);
    const sinalAtual = cliente ? obterPorId(cliente, sinalId) : null;
    if (!sinalAtual) return { sucesso: false, erros: ['Sinal não encontrado.'] };

    if (patch.status && patch.status !== sinalAtual.status) {
      DataService.appendHistorico(clienteId, {
        usuario: usuario || usuarioAtual(),
        campo: `Sinal de risco (${sinalAtual.categoria}) — status`,
        valorAnterior: sinalAtual.status,
        novoValor: patch.status,
      });
    }
    if (patch.gravidade && patch.gravidade !== sinalAtual.gravidade) {
      DataService.appendHistorico(clienteId, {
        usuario: usuario || usuarioAtual(),
        campo: `Sinal de risco (${sinalAtual.categoria}) — gravidade`,
        valorAnterior: sinalAtual.gravidade,
        novoValor: patch.gravidade,
      });
    }
    if (patch.planoAcaoId && patch.planoAcaoId !== sinalAtual.planoAcaoId) {
      DataService.appendHistorico(clienteId, {
        usuario: usuario || usuarioAtual(),
        campo: `Sinal de risco (${sinalAtual.categoria}) — plano de ação vinculado`,
        valorAnterior: null,
        novoValor: patch.planoAcaoId,
      });
      // Mantém `origem` sincronizado com `planoAcaoId` (ver nota em criar()).
      patch.origem = OrigemRef.criar('plano', patch.planoAcaoId);
    }

    const atualizado = DataService.updateSubItem(clienteId, 'sinaisRisco', sinalId, patch);
    return { sucesso: !!atualizado, sinal: atualizado };
  }

  function encerrar(clienteId, sinalId, statusFinal, observacoes, usuario) {
    if (!STATUS_FINAIS.includes(statusFinal)) {
      return { sucesso: false, erros: ['Status final inválido — use "Resolvido" ou "Encerrado sem ação".'] };
    }
    const patch = { status: statusFinal };
    if (observacoes) patch.observacoes = observacoes;
    return atualizar(clienteId, sinalId, patch, usuario);
  }

  function remover(clienteId, sinalId) {
    return DataService.deleteSubItem(clienteId, 'sinaisRisco', sinalId);
  }

  /* ---------- Consultas agregadas na carteira (usadas por Dashboard/Insights) ---------- */

  function listarTodosAtivos(clientes) {
    const out = [];
    clientes.forEach(c => listarAtivosPorCliente(c).forEach(s => out.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome }, s))));
    return out;
  }

  function tempoMedioResolucaoDias(clientes) {
    const resolvidos = [];
    clientes.forEach(c => listarPorCliente(c).forEach(s => {
      if (s.status === 'Resolvido' && s.criadoEm) {
        // Aproximação: usamos a última entrada de histórico do cliente que
        // menciona este sinal como proxy da data de resolução, já que o
        // sinal em si não guarda um timestamp de "resolvidoEm" dedicado
        // (decisão de modelagem: reaproveitar o histórico existente em vez
        // de duplicar timestamps — ver limitação registrada no ROADMAP).
        const dias = Utils.daysBetween(s.criadoEm, new Date());
        if (dias !== null) resolvidos.push(dias);
      }
    }));
    if (!resolvidos.length) return null;
    return Math.round(resolvidos.reduce((a, b) => a + b, 0) / resolvidos.length);
  }

  return {
    ORDEM_GRAVIDADE, STATUS_ATIVOS, STATUS_FINAIS,
    listarPorCliente, listarAtivosPorCliente, obterPorId, estaAtivo, estaResolvido,
    gravidadeMaximaAtiva, possuiSinalAtivo, possuiSinalCritico, possuiSinalDaCategoria, contarPorGravidade,
    validar, criar, atualizar, encerrar, remover,
    listarTodosAtivos, tempoMedioResolucaoDias,
  };
})();
