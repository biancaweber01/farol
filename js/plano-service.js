/* ==========================================================================
   plano-service.js — PlanoService
   ==========================================================================
   Regras de negócio relacionadas à sub-coleção "planos" (planos de ação)
   de um cliente. NUNCA acessa localStorage diretamente — toda persistência
   passa exclusivamente pelo DataService.

   Evolução 1 (sugestão da Letícia): um Plano de Ação passou a poder ter
   múltiplos TÓPICOS, cada um com seus próprios campos de acompanhamento.
   status/prioridade/percentualConcluido do PLANO são sempre DERIVADOS dos
   tópicos, nunca editados à mão — isso é o que permite os 7 outros
   arquivos do sistema (Dashboard, Feed, Health Score, Insights, Riscos,
   Timeline, Agenda, Central de Informações) continuarem lendo exatamente
   os mesmos campos de sempre (`titulo`, `prazo`, `status`, `prioridade`),
   sem nenhuma alteração — ver DIAGNOSTICO_PLANO_TOPICOS.md.

   Evolução 2 (este refinamento): o Plano passou a ter um TÍTULO próprio,
   independente do Evento/Origem — antes, `titulo` era uma cópia do Evento
   (o que fazia o Evento aparecer, incorretamente, como "nome" do plano).
   Agora `titulo` é digitado pelo usuário; `origemTipo`/`origem` guardam de
   onde o plano nasceu (Visita, SAC, Reunião, etc.), e o vínculo com uma
   Visita específica usa o padrão já existente `OrigemRef` (não um campo
   solto como `visitaId` — ver origem-ref.js e o precedente de
   `sinalRisco.planoAcaoId`, que o próprio projeto já identificou como
   anti-padrão a evitar). Os tópicos ganharam Área Responsável, Responsável
   pela Ação, Prazo próprio (independente do prazo geral do plano),
   Observações e Data de Conclusão (automática) — ver
   AUDITORIA_PLANO_REFINAMENTO_ORIGEM_VISITA.md.

   Compatibilidade de nomes de campo do tópico: a versão anterior usava
   `urgencia` e `sugestaoMelhoria`; este refinamento passa a gravar
   `prioridade` e `acaoSolucaoProposta` (nomes pedidos), mas CONTINUA
   lendo os nomes antigos como alias, nunca removendo o que já foi salvo —
   um tópico criado antes deste refinamento continua funcionando sem
   qualquer edição manual.

   Regras de negócio que vivem aqui (não no DataService):
   - Pelo menos 1 tópico é obrigatório para criar um plano.
   - Status/prioridade/percentualConcluido do plano são sempre recalculados
     a partir dos tópicos (nunca editados diretamente) — ver `_derivar()`.
   - Planos no formato antigo (sem `topicos`, ou com nomes de campo
     antigos) são migrados automaticamente na leitura, de forma aditiva e
     idempotente: nenhum campo antigo é removido, e reler o mesmo plano
     várias vezes nunca duplica nem altera nada.
   - Data de conclusão de um tópico é preenchida automaticamente quando o
     status daquele tópico muda para "Concluído" (e limpa se revertido) —
     nunca digitada manualmente.
   - Toda criação de plano gera uma entrada de histórico do cliente.
   - Toda mudança de status (do plano, já derivada) gera uma entrada de
     histórico própria.
   - Comentários continuam anexados ao plano (não por tópico, nesta versão).
   ========================================================================== */

const PlanoService = (() => {

  const ORDEM_PRIORIDADE = { 'Alta': 3, 'Média': 2, 'Baixa': 1 };
  const STATUS_VALIDOS = ['Não iniciado', 'Em andamento', 'Atrasado', 'Concluído'];
  const ORIGENS_VALIDAS = ['Visita', 'SAC', 'Reunião', 'Solicitação do cliente', 'Identificação do CS', 'Outro'];

  function usuarioAtual() {
    return (typeof Storage !== 'undefined' && Storage.getConfig().usuarioAtual) || 'Usuário';
  }

  /** Lê `prioridade` de um tópico aceitando o nome antigo (`urgencia`)
   * como alias, sem nunca remover o campo antigo do objeto. */
  function _prioridadeTopico(t) {
    return t.prioridade || t.urgencia || 'Média';
  }

  /** Lê a ação/solução proposta aceitando o nome antigo
   * (`sugestaoMelhoria`) como alias. */
  function _acaoTopico(t) {
    return t.acaoSolucaoProposta || t.sugestaoMelhoria || '';
  }

  /** Migração automática, aditiva e idempotente: um plano do formato
   * anterior a este refinamento (sem `topicos`, formato ainda mais antigo)
   * ganha um único tópico — mesma lógica já validada, preservada sem
   * alteração. Além disso, garante os campos novos do PLANO (`titulo`
   * próprio, `origemTipo`) com defaults seguros, sem nunca sobrescrever um
   * valor já existente. */
  function _migrarSeNecessario(plano) {
    if (!Array.isArray(plano.topicos)) {
      plano.topicos = [{
        id: Utils.uid('topico'),
        titulo: plano.titulo || 'Tópico',
        apontamentosDaArea: plano.descricao || '',
        problemaIdentificado: '',
        causa: '',
        prioridade: plano.prioridade || 'Média',
        sugestaoMelhoria: '',
        status: plano.status || 'Não iniciado',
        criadoEm: plano.criadoEm || new Date().toISOString(),
      }];
    }
    // Título do Plano — refinamento: antes deste momento, `titulo` podia
    // ser uma cópia do Evento (versão anterior desta evolução). Não há
    // como distinguir com certeza absoluta "título copiado do evento" de
    // "título genuinamente igual ao evento por coincidência", então a
    // migração é conservadora: só preenche `titulo` quando ele realmente
    // não existir (nunca sobrescreve um valor já presente, mesmo que
    // tenha sido uma cópia do evento em versão anterior — o usuário pode
    // editar manualmente depois, sem perder o que já estava visível).
    if (!plano.titulo) plano.titulo = plano.evento || 'Plano de ação';
    if (!plano.origemTipo) plano.origemTipo = plano.evento ? 'Outro' : 'Outro';
    if (plano.origem === undefined) plano.origem = null;

    // Campos novos de cada tópico — defaults seguros, sem gravação
    // automática além do que já acontece na leitura; nomes antigos
    // (urgencia/sugestaoMelhoria) permanecem intactos, nunca removidos.
    plano.topicos.forEach(t => {
      if (t.areaResponsavel === undefined) t.areaResponsavel = '';
      if (t.responsavelAcao === undefined) t.responsavelAcao = '';
      if (t.prazo === undefined) t.prazo = null;
      if (t.observacoes === undefined) t.observacoes = '';
      if (t.dataConclusao === undefined) t.dataConclusao = t.status === 'Concluído' ? (t.criadoEm || new Date().toISOString()) : null;
    });
    return plano;
  }

  /** Recalcula status / prioridade (maior prioridade entre os tópicos
   * ainda não concluídos) / percentual do plano a partir do estado atual
   * dos tópicos — nunca editado à mão. Também mantém `dataConclusao` de
   * cada tópico sincronizada com o status (preenchida automaticamente ao
   * concluir, limpa se o status for revertido) — sem exigir digitação. */
  function _derivar(plano) {
    const topicos = plano.topicos || [];

    topicos.forEach(t => {
      if (t.status === 'Concluído' && !t.dataConclusao) t.dataConclusao = new Date().toISOString();
      if (t.status !== 'Concluído' && t.dataConclusao) t.dataConclusao = null;
    });

    if (!topicos.length) {
      plano.status = plano.status || 'Não iniciado';
      plano.percentualConcluido = 0;
      return plano;
    }

    const concluidos = topicos.filter(t => t.status === 'Concluído');
    if (concluidos.length === topicos.length) plano.status = 'Concluído';
    else if (topicos.some(t => t.status !== 'Não iniciado')) plano.status = 'Em andamento';
    else plano.status = 'Não iniciado';

    const abertos = topicos.filter(t => t.status !== 'Concluído');
    const referencia = abertos.length ? abertos : topicos;
    plano.prioridade = referencia.reduce((maior, t) => {
      const atual = _prioridadeTopico(t);
      return (ORDEM_PRIORIDADE[atual] || 0) > (ORDEM_PRIORIDADE[maior] || 0) ? atual : maior;
    }, 'Baixa');

    plano.percentualConcluido = Math.round((concluidos.length / topicos.length) * 100);
    return plano;
  }

  function _comDerivacao(plano) {
    if (!plano) return plano;
    _migrarSeNecessario(plano);
    _derivar(plano);
    return plano;
  }

  function listarPorCliente(cliente) {
    return (cliente.planos || []).map(_comDerivacao);
  }

  /** Normaliza um tópico recebido do formulário: garante todos os campos
   * (novos e antigos, para nunca perder um alias já em uso) e um id. */
  function _normalizarTopico(t) {
    return Object.assign({
      id: Utils.uid('topico'),
      titulo: '',
      areaResponsavel: '',
      responsavelAcao: '',
      prazo: null,
      prioridade: 'Média',
      status: 'Não iniciado',
      apontamentosDaArea: '',
      problemaIdentificado: '',
      causa: '',
      acaoSolucaoProposta: '',
      observacoes: '',
      dataConclusao: null,
      criadoEm: new Date().toISOString(),
    }, t);
  }

  /** `dadosPlano` deve conter `topicos` (array, mínimo 1 item) — a
   * obrigatoriedade de pelo menos 1 tópico é validada na tela (modal),
   * não duplicada aqui, mas o Service também não cria um plano sem
   * nenhum tópico: se vier vazio, garante ao menos um tópico em branco
   * para nunca persistir um plano estruturalmente inválido. */
  function criar(clienteId, dadosPlano, usuario) {
    const topicos = (dadosPlano.topicos && dadosPlano.topicos.length ? dadosPlano.topicos : [{}]).map(_normalizarTopico);

    const novo = Object.assign({
      id: Utils.uid('plano'),
      criadoEm: new Date().toISOString(),
      origemTipo: 'Outro',
      origem: null,
      comentarios: [],
    }, dadosPlano, { topicos });

    _derivar(novo);

    const resultado = DataService.addSubItem(clienteId, 'planos', novo);
    if (!resultado) return null;

    DataService.appendHistorico(clienteId, {
      usuario: usuario || usuarioAtual(),
      campo: 'Plano de ação criado',
      valorAnterior: null,
      novoValor: novo.titulo || 'Plano de ação',
    });
    return novo;
  }

  /** Atualiza campos de nível de Plano (título, origemTipo, origem,
   * responsavelCS, prazo geral, comentários) — nunca usado para alterar
   * status/prioridade/percentual diretamente; esses são sempre
   * recalculados a partir dos tópicos por `atualizarTopicos()`. */
  function atualizar(clienteId, planoId, patch, usuario) {
    const cliente = DataService.getClienteById(clienteId);
    const planoAtual = cliente ? cliente.planos.find(x => x.id === planoId) : null;
    if (planoAtual) _comDerivacao(planoAtual);
    return DataService.updateSubItem(clienteId, 'planos', planoId, patch);
  }

  /** Substitui a lista de tópicos do plano (usado pelo modal, que edita
   * todos os tópicos de uma vez) e recalcula status/prioridade/percentual
   * derivados — gerando entrada de histórico quando o status GERAL do
   * plano muda como consequência, mesmo comportamento já validado antes
   * deste refinamento. */
  function atualizarTopicos(clienteId, planoId, topicos, usuario) {
    const cliente = DataService.getClienteById(clienteId);
    const plano = cliente ? cliente.planos.find(x => x.id === planoId) : null;
    if (!plano) return null;

    const statusAnterior = _comDerivacao(plano).status;
    const topicosNormalizados = topicos.map(_normalizarTopico);

    const patch = { topicos: topicosNormalizados };
    _derivar(Object.assign(plano, patch));
    patch.topicos = plano.topicos; // já com dataConclusao sincronizada por _derivar
    patch.status = plano.status;
    patch.prioridade = plano.prioridade;
    patch.percentualConcluido = plano.percentualConcluido;

    if (statusAnterior !== plano.status) {
      DataService.appendHistorico(clienteId, {
        usuario: usuario || usuarioAtual(),
        campo: `Plano "${plano.titulo || 'Plano de ação'}" — status`,
        valorAnterior: statusAnterior,
        novoValor: plano.status,
      });
    }
    return DataService.updateSubItem(clienteId, 'planos', planoId, patch);
  }

  function adicionarComentario(clienteId, planoId, texto, usuario) {
    const cliente = DataService.getClienteById(clienteId);
    const plano = cliente ? cliente.planos.find(x => x.id === planoId) : null;
    if (!plano) return null;

    plano.comentarios = plano.comentarios || [];
    plano.comentarios.push({
      data: new Date().toISOString(),
      autor: usuario || usuarioAtual(),
      texto,
    });
    return DataService.updateSubItem(clienteId, 'planos', planoId, { comentarios: plano.comentarios });
  }

  function remover(clienteId, planoId) {
    return DataService.deleteSubItem(clienteId, 'planos', planoId);
  }

  /** Resolve a visita relacionada ao plano (se `origem` apontar para uma
   * visita), reutilizando o utilitário já existente OrigemRef — nunca
   * duplicando dados da visita, só resolvendo a referência. */
  function visitaRelacionada(cliente, plano) {
    return OrigemRef.resolver(cliente, plano.origem);
  }

  return {
    listarPorCliente, criar, atualizar, atualizarTopicos, adicionarComentario, remover,
    visitaRelacionada, STATUS_VALIDOS, ORIGENS_VALIDAS,
    _prioridadeTopico, _acaoTopico, // expostas para a tela ler com alias, sem duplicar a lógica
  };
})();
