/* ==========================================================================
   feed-service.js — FeedService
   ==========================================================================
   Serviço central da funcionalidade "Meu Dia": responde a duas perguntas
   do usuário ao abrir o sistema —

   1. "O que eu preciso saber e fazer hoje?"  → gerarResumoDoDia()
   2. "O que mudou desde a última vez que usei o sistema?" → gerarFeed()

   Toda a inteligência de detecção, agrupamento, deduplicação e priorização
   de eventos fica concentrada aqui. As telas (dashboard.js) apenas chamam
   FeedService e renderizam o que ele devolve — nenhuma lógica de negócio
   vive na camada de apresentação.

   FeedService consome Storage/ClienteService/Health/Insights (os motores
   e fachadas já existentes) para ler dados — não acessa localStorage
   diretamente, seguindo o mesmo padrão arquitetural dos demais Services.

   ==========================================================================
   COMO ADICIONAR UMA NOVA CATEGORIA DE EVENTO NO FUTURO
   ==========================================================================
   O feed é construído por uma lista de "detectores" (ver DETECTORES abaixo).
   Cada detector é uma função independente que recebe a carteira do usuário
   e o timestamp do último acesso, e devolve uma lista de eventos no formato
   padrão (ver `criarEvento`). Para adicionar uma nova categoria (ex:
   "Oportunidade CS" quando esse módulo existir):

     1. Escrever uma função `detectarNovaCategoria(clientes, desde)` que
        devolve eventos no formato de `criarEvento(...)`.
     2. Adicionar essa função à lista DETECTORES.
     3. Se a nova categoria precisar de um peso de prioridade específico,
        adicionar uma entrada em PRIORIDADE_POR_TIPO.
     4. Se precisar de uma ação rápida própria, adicionar em AÇÕES_POR_TIPO
        (ver acoesRapidasDoEvento).

   Nenhuma outra parte do FeedService, e nenhuma tela, precisa ser alterada
   para isso — é por isso que o Feed já está pronto para o módulo de
   Oportunidades CS se integrar naturalmente quando for implementado.
   ========================================================================== */

const FeedService = (() => {

  /* ==========================================================================
     Formato padrão de evento
     ========================================================================== */

  function criarEvento({ tipo, severidade, texto, data, clienteId, clienteNome, detalhe }) {
    return {
      id: Utils.uid('evt'),
      tipo,                 // categoria do evento (ver TIPOS_EVENTO)
      severidade,            // 'critica' | 'alta' | 'media' | 'baixa' | 'positiva'
      texto,                 // frase pronta para exibição, já com o nome do cliente embutido
      detalhe: detalhe || '',
      data,                  // ISO string — quando o evento de fato aconteceu
      clienteId: clienteId || null,
      clienteNome: clienteNome || null,
    };
  }

  const TIPOS_EVENTO = {
    FAROL_PIOROU: 'farol_piorou',
    FAROL_MELHOROU: 'farol_melhorou',
    HEALTH_SCORE_CAIU: 'health_score_caiu',
    HEALTH_SCORE_SUBIU: 'health_score_subiu',
    SEM_CONTATO: 'sem_contato',
    SEM_VISITA: 'sem_visita',
    SAC_NOVO: 'sac_novo',
    SAC_CRITICO: 'sac_critico',
    SAC_ENCERRADO: 'sac_encerrado',
    PLANO_CRIADO: 'plano_criado',
    PLANO_VENCIDO: 'plano_vencido',
    VISITA_NOVA: 'visita_nova',
    VISITA_AGENDADA: 'visita_agendada',
    CLIENTE_CRITICO: 'cliente_critico',
    ESTRATEGICO_SEM_PLANO: 'estrategico_sem_plano',
    IMPORTACAO_REALIZADA: 'importacao_realizada',
    CADASTRO_ALTERADO: 'cadastro_alterado',
    RESPONSAVEL_ALTERADO: 'responsavel_alterado',
    SINAL_RISCO_IDENTIFICADO: 'sinal_risco_identificado',
  };

  // Prioridade menor = aparece primeiro no feed. Reflete a ordem de
  // importância pedida: risco crítico > SAC crítico > sem contato > plano
  // vencido > health score caiu > eventos informativos (importação, etc).
  const PRIORIDADE_POR_TIPO = {
    [TIPOS_EVENTO.CLIENTE_CRITICO]: 1,
    [TIPOS_EVENTO.SINAL_RISCO_IDENTIFICADO]: 1,
    [TIPOS_EVENTO.FAROL_PIOROU]: 2,
    [TIPOS_EVENTO.SAC_CRITICO]: 3,
    [TIPOS_EVENTO.SEM_CONTATO]: 4,
    [TIPOS_EVENTO.SEM_VISITA]: 5,
    [TIPOS_EVENTO.PLANO_VENCIDO]: 6,
    [TIPOS_EVENTO.ESTRATEGICO_SEM_PLANO]: 7,
    [TIPOS_EVENTO.HEALTH_SCORE_CAIU]: 8,
    [TIPOS_EVENTO.SAC_NOVO]: 9,
    [TIPOS_EVENTO.RESPONSAVEL_ALTERADO]: 10,
    [TIPOS_EVENTO.CADASTRO_ALTERADO]: 11,
    [TIPOS_EVENTO.PLANO_CRIADO]: 12,
    [TIPOS_EVENTO.VISITA_NOVA]: 13,
    [TIPOS_EVENTO.VISITA_AGENDADA]: 13,
    [TIPOS_EVENTO.SAC_ENCERRADO]: 14,
    [TIPOS_EVENTO.HEALTH_SCORE_SUBIU]: 15,
    [TIPOS_EVENTO.FAROL_MELHOROU]: 15,
    [TIPOS_EVENTO.IMPORTACAO_REALIZADA]: 16,
  };

  // Ações rápidas disponíveis por tipo de evento (rótulo + rota/handler).
  // A tela é responsável por interpretar a ação; o Service só diz QUAIS
  // ações fazem sentido para aquele tipo de evento.
  const ACOES_POR_TIPO = {
    default: ['abrir_cliente'],
    [TIPOS_EVENTO.SEM_CONTATO]: ['abrir_cliente', 'registrar_anotacao'],
    [TIPOS_EVENTO.SEM_VISITA]: ['abrir_cliente', 'registrar_visita'],
    [TIPOS_EVENTO.SAC_NOVO]: ['abrir_cliente'],
    [TIPOS_EVENTO.SAC_CRITICO]: ['abrir_cliente'],
    [TIPOS_EVENTO.PLANO_VENCIDO]: ['abrir_cliente', 'criar_plano'],
    [TIPOS_EVENTO.ESTRATEGICO_SEM_PLANO]: ['abrir_cliente', 'criar_plano'],
    [TIPOS_EVENTO.CLIENTE_CRITICO]: ['abrir_cliente', 'registrar_visita'],
    [TIPOS_EVENTO.FAROL_PIOROU]: ['abrir_cliente', 'registrar_visita'],
    [TIPOS_EVENTO.VISITA_AGENDADA]: ['abrir_cliente'],
    [TIPOS_EVENTO.IMPORTACAO_REALIZADA]: [],
    [TIPOS_EVENTO.SINAL_RISCO_IDENTIFICADO]: ['abrir_cliente', 'registrar_visita'],
  };

  function acoesRapidasDoEvento(tipo) {
    return ACOES_POR_TIPO[tipo] || ACOES_POR_TIPO.default;
  }

  /* ==========================================================================
     Carteira do usuário (personalização — item "Personalização" do pedido)
     ==========================================================================
     Mesma regra já usada em "Minha Carteira": responsável CS ou gerente de
     contas. Estruturado como função própria para que, quando a visão
     consolidada de gestor for implementada, baste trocar esta função (ou
     adicionar um parâmetro de modo) sem tocar nos detectores nem no
     restante do FeedService. */

  function carteiraDoUsuario(usuario) {
    const todos = Storage.getClientes().filter(c => c.cadastro.ativo);
    const meus = todos.filter(c => c.cadastro.responsavelCS === usuario || c.cadastro.gerenteContas === usuario);
    return meus.length ? meus : todos; // fallback: sem vínculo, mostra a carteira toda
  }

  /* ==========================================================================
     RESUMO DO DIA — números para o card de saudação
     ========================================================================== */

  function gerarResumoDoDia(usuario) {
    const clientes = carteiraDoUsuario(usuario);
    const hojeISO = Storage.todayISO();

    const visitasAgendadasHoje = [];
    clientes.forEach(c => (c.visitas || []).forEach(v => { if (v.data === hojeISO) visitasAgendadasHoje.push({ cliente: c, visita: v }); }));

    const sacsCriticos = [];
    clientes.forEach(c => Insights.sacsCriticosAbertos(c).forEach(s => sacsCriticos.push({ cliente: c, sac: s })));

    const clientesCriticos = clientes.filter(c => {
      const snap = Storage.getUltimoSnapshot(c);
      return snap && (snap.farol === 'Crítico' || snap.farol === 'Vermelho');
    });

    const semContato45 = clientes.filter(c => {
      const dias = Insights.diasSemContato(c);
      return dias !== null && dias > 45;
    });

    const planosVencidos = [];
    clientes.forEach(c => (c.planos || []).forEach(p => {
      if (p.status !== 'Concluído' && p.prazo && Utils.daysBetween(p.prazo) > 0) planosVencidos.push({ cliente: c, plano: p });
    }));

    return {
      usuario,
      visitasAgendadasHoje: visitasAgendadasHoje.length,
      sacsCriticos: sacsCriticos.length,
      clientesCriticos: clientesCriticos.length,
      semContato45: semContato45.length,
      planosVencidos: planosVencidos.length,
      // dados completos, para telas que quiserem listar (não só contar)
      detalhes: { visitasAgendadasHoje, sacsCriticos, clientesCriticos, semContato45, planosVencidos },
    };
  }

  /* ==========================================================================
     DETECTORES — cada um observa um tipo de mudança e devolve eventos.
     Todos recebem (clientes, desde) e devolvem um array de eventos.
     "desde" é o timestamp ISO do último acesso ao Feed, ou null se for a
     primeira vez (nesse caso, detectores de "mudança" não disparam nada,
     para não inundar o feed de primeira visita com o histórico inteiro).
     ========================================================================== */

  function detectarFarolAlterado(clientes, desde) {
    if (!desde) return [];
    const eventos = [];
    clientes.forEach(c => {
      const ordenados = [...c.snapshots].sort((a, b) => a.mes.localeCompare(b.mes));
      if (ordenados.length < 2) return;
      const atual = ordenados[ordenados.length - 1];
      const anterior = ordenados[ordenados.length - 2];
      if (!atual.farol || !anterior.farol || atual.farol === anterior.farol) return;
      // Só considera "recente" (para o feed) se o snapshot mais novo for do
      // mês atual — evita reabrir eventos de farol antigos a cada acesso.
      if (atual.mes !== Storage.currentMonthKey()) return;

      const ordem = ['Verde', 'Amarelo', 'Vermelho', 'Crítico'];
      const piorou = ordem.indexOf(atual.farol) > ordem.indexOf(anterior.farol);
      eventos.push(criarEvento({
        tipo: piorou ? TIPOS_EVENTO.FAROL_PIOROU : TIPOS_EVENTO.FAROL_MELHOROU,
        severidade: piorou ? (atual.farol === 'Crítico' ? 'critica' : 'alta') : 'positiva',
        texto: piorou
          ? `${c.cadastro.nome} entrou em Farol ${atual.farol}.`
          : `${c.cadastro.nome} melhorou para Farol ${atual.farol}.`,
        detalhe: `Antes: ${anterior.farol} (${Utils.monthLabel(anterior.mes)}) → Agora: ${atual.farol} (${Utils.monthLabel(atual.mes)})`,
        data: desde, // a mudança em si não tem timestamp exato (vem de snapshot mensal); usa a janela do feed
        clienteId: c.cadastro.id,
        clienteNome: c.cadastro.nome,
      }));
    });
    return eventos;
  }

  function detectarHealthScoreAlterado(clientes, desde) {
    if (!desde) return [];
    const eventos = [];
    clientes.forEach(c => {
      const evo = Health.evolucaoMensal(c);
      if (evo.length < 2) return;
      const atual = evo[evo.length - 1];
      const anterior = evo[evo.length - 2];
      const diff = atual.score - anterior.score;
      if (Math.abs(diff) < 5) return; // varia pouco, não é relevante para o feed
      if (atual.mes !== Storage.currentMonthKey()) return;

      const subiu = diff > 0;
      eventos.push(criarEvento({
        tipo: subiu ? TIPOS_EVENTO.HEALTH_SCORE_SUBIU : TIPOS_EVENTO.HEALTH_SCORE_CAIU,
        severidade: subiu ? 'positiva' : (diff <= -15 ? 'alta' : 'media'),
        texto: subiu
          ? `${c.cadastro.nome} aumentou o Health Score de ${anterior.score} para ${atual.score}.`
          : `${c.cadastro.nome} caiu o Health Score de ${anterior.score} para ${atual.score}.`,
        data: desde,
        clienteId: c.cadastro.id,
        clienteNome: c.cadastro.nome,
      }));
    });
    return eventos;
  }

  function detectarSemContato(clientes) {
    const eventos = [];
    clientes.forEach(c => {
      const dias = Insights.diasSemContato(c);
      if (dias === null || dias <= 45) return;
      eventos.push(criarEvento({
        tipo: TIPOS_EVENTO.SEM_CONTATO,
        severidade: dias > 90 ? 'alta' : 'media',
        texto: `${c.cadastro.nome} está sem contato há mais de ${dias} dias.`,
        data: new Date().toISOString(),
        clienteId: c.cadastro.id,
        clienteNome: c.cadastro.nome,
      }));
    });
    return eventos;
  }

  function detectarSemVisita(clientes) {
    const eventos = [];
    clientes.forEach(c => {
      const dias = Insights.diasSemVisita(c);
      const cadenciaEsperada = Health.CADENCIA_DIAS[c.cadastro.modeloAtendimento] || 180;
      // dias === null significa "nunca teve nenhuma visita registrada" —
      // é o caso MAIS relevante, não o menos (bug corrigido: antes isso
      // era tratado como "não gerar evento", silenciando exatamente os
      // clientes que mais precisam de atenção).
      if (dias === null) {
        // Tech Touch não depende de visita presencial por natureza do
        // modelo de atendimento — não é tratado como pendência aqui.
        if (c.cadastro.modeloAtendimento === 'Tech Touch') return;
        eventos.push(criarEvento({
          tipo: TIPOS_EVENTO.SEM_VISITA,
          severidade: 'media',
          texto: `${c.cadastro.nome} nunca teve uma visita registrada.`,
          data: new Date().toISOString(),
          clienteId: c.cadastro.id,
          clienteNome: c.cadastro.nome,
        }));
        return;
      }
      if (dias <= cadenciaEsperada) return;
      eventos.push(criarEvento({
        tipo: TIPOS_EVENTO.SEM_VISITA,
        severidade: dias > cadenciaEsperada * 2 ? 'alta' : 'media',
        texto: `${c.cadastro.nome} ficou mais de ${dias} dias sem visita.`,
        data: new Date().toISOString(),
        clienteId: c.cadastro.id,
        clienteNome: c.cadastro.nome,
      }));
    });
    return eventos;
  }

  function detectarSinaisRisco(clientes, desde) {
    const eventos = [];
    clientes.forEach(c => {
      RiscoService.listarPorCliente(c).forEach(s => {
        const criadoRecente = desde ? new Date(s.criadoEm) > new Date(desde) : false;
        const descricaoEvento = s.tipo || s.descricao || s.categoria;
        if (criadoRecente) {
          eventos.push(criarEvento({
            tipo: TIPOS_EVENTO.SINAL_RISCO_IDENTIFICADO,
            severidade: s.gravidade === 'Crítica' ? 'critica' : s.gravidade === 'Alta' ? 'alta' : s.gravidade === 'Média' ? 'media' : 'baixa',
            texto: `${c.cadastro.nome} — ${descricaoEvento}.`,
            detalhe: `Categoria: ${s.categoria} · Gravidade: ${s.gravidade}`,
            data: s.criadoEm,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        } else if (RiscoService.estaAtivo(s) && (s.gravidade === 'Crítica' || s.gravidade === 'Alta')) {
          // Sinal grave já existente (não necessariamente novo desde o
          // último acesso), mas ainda ativo — continua relevante para o
          // resumo do dia mesmo que não seja "novidade" no feed, mesmo
          // padrão já usado para SAC crítico.
          eventos.push(criarEvento({
            tipo: TIPOS_EVENTO.SINAL_RISCO_IDENTIFICADO,
            severidade: s.gravidade === 'Crítica' ? 'critica' : 'alta',
            texto: `${c.cadastro.nome} possui sinal de risco em aberto: ${descricaoEvento}.`,
            detalhe: `Categoria: ${s.categoria} · Gravidade: ${s.gravidade} · Status: ${s.status}`,
            data: s.criadoEm,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        }
      });
    });
    return eventos;
  }

  function detectarSacs(clientes, desde) {
    const eventos = [];
    clientes.forEach(c => {
      (c.sacs || []).forEach(s => {
        const criadoRecente = desde ? new Date(s.criadoEm) > new Date(desde) : false;
        if (criadoRecente) {
          eventos.push(criarEvento({
            tipo: s.prioridade === 'Crítica' ? TIPOS_EVENTO.SAC_CRITICO : TIPOS_EVENTO.SAC_NOVO,
            severidade: s.prioridade === 'Crítica' ? 'critica' : 'media',
            texto: s.prioridade === 'Crítica'
              ? `${c.cadastro.nome} abriu um SAC crítico: ${s.titulo}.`
              : `${c.cadastro.nome} abriu um novo SAC: ${s.titulo}.`,
            data: s.criadoEm,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        } else if (s.prioridade === 'Crítica' && s.status !== 'Encerrado' && s.status !== 'Resolvido') {
          // SAC crítico já existente (não necessariamente novo desde o
          // último acesso), mas ainda aberto — continua relevante para o
          // resumo do dia mesmo que não seja "novidade" no feed.
          eventos.push(criarEvento({
            tipo: TIPOS_EVENTO.SAC_CRITICO,
            severidade: 'critica',
            texto: `${c.cadastro.nome} tem um SAC crítico aguardando retorno: ${s.titulo}.`,
            data: s.criadoEm,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        }
        if (desde && (s.status === 'Encerrado' || s.status === 'Resolvido')) {
          // Não temos timestamp de quando o SAC foi encerrado (só o de
          // criação) — usamos criadoEm como aproximação apenas se o SAC
          // como um todo é recente; SACs antigos encerrados não reaparecem.
          const criadoDesde = new Date(s.criadoEm) > new Date(desde);
          if (criadoDesde) {
            eventos.push(criarEvento({
              tipo: TIPOS_EVENTO.SAC_ENCERRADO,
              severidade: 'positiva',
              texto: `SAC de ${c.cadastro.nome} foi encerrado: ${s.titulo}.`,
              data: s.criadoEm,
              clienteId: c.cadastro.id,
              clienteNome: c.cadastro.nome,
            }));
          }
        }
      });
    });
    return eventos;
  }

  function detectarPlanos(clientes, desde) {
    const eventos = [];
    clientes.forEach(c => {
      (c.planos || []).forEach(p => {
        const criadoRecente = desde ? new Date(p.criadoEm) > new Date(desde) : false;
        if (criadoRecente) {
          eventos.push(criarEvento({
            tipo: TIPOS_EVENTO.PLANO_CRIADO,
            severidade: 'baixa',
            texto: `Plano de ação criado para ${c.cadastro.nome}: ${p.titulo}.`,
            data: p.criadoEm,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        }
        if (p.status !== 'Concluído' && p.prazo && Utils.daysBetween(p.prazo) > 0) {
          eventos.push(criarEvento({
            tipo: TIPOS_EVENTO.PLANO_VENCIDO,
            severidade: 'alta',
            texto: `Plano de ação de ${c.cadastro.nome} venceu: ${p.titulo}.`,
            detalhe: `Venceu em ${Utils.formatDate(p.prazo)}`,
            data: p.prazo,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        }
      });
    });
    return eventos;
  }

  function detectarVisitas(clientes, desde) {
    const eventos = [];
    const hojeISO = Storage.todayISO();
    clientes.forEach(c => {
      (c.visitas || []).forEach(v => {
        const registradaRecente = desde && v.criadoEm ? new Date(v.criadoEm) > new Date(desde) : false;
        if (registradaRecente && v.data <= hojeISO) {
          eventos.push(criarEvento({
            tipo: TIPOS_EVENTO.VISITA_NOVA,
            severidade: 'baixa',
            texto: `Visita registrada com ${c.cadastro.nome}${v.tipo ? ' — ' + v.tipo : ''}.`,
            data: v.criadoEm,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        }
        if (v.data === hojeISO) {
          eventos.push(criarEvento({
            tipo: TIPOS_EVENTO.VISITA_AGENDADA,
            severidade: 'media',
            texto: `Visita agendada hoje com ${c.cadastro.nome}${v.tipo ? ' — ' + v.tipo : ''}.`,
            data: v.data,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        }
      });
    });
    return eventos;
  }

  function detectarClientesCriticos(clientes) {
    const eventos = [];
    clientes.forEach(c => {
      const snap = Storage.getUltimoSnapshot(c);
      if (!snap || snap.farol !== 'Crítico') return;
      eventos.push(criarEvento({
        tipo: TIPOS_EVENTO.CLIENTE_CRITICO,
        severidade: 'critica',
        texto: `${c.cadastro.nome} está em situação crítica.`,
        detalhe: snap.motivos ? `Motivo: ${snap.motivos}` : '',
        data: new Date().toISOString(),
        clienteId: c.cadastro.id,
        clienteNome: c.cadastro.nome,
      }));
    });
    return eventos;
  }

  function detectarEstrategicoSemPlano(clientes) {
    const eventos = [];
    clientes.forEach(c => {
      if (c.cadastro.segmento !== 'Estratégico') return;
      const snap = Storage.getUltimoSnapshot(c);
      if (!snap || (snap.farol !== 'Vermelho' && snap.farol !== 'Crítico')) return;
      const planosAtivos = (c.planos || []).filter(p => p.status !== 'Concluído');
      if (planosAtivos.length > 0) return;
      eventos.push(criarEvento({
        tipo: TIPOS_EVENTO.ESTRATEGICO_SEM_PLANO,
        severidade: 'alta',
        texto: `${c.cadastro.nome} é estratégico e está em risco, mas não tem plano de ação aberto.`,
        data: new Date().toISOString(),
        clienteId: c.cadastro.id,
        clienteNome: c.cadastro.nome,
      }));
    });
    return eventos;
  }

  function detectarCadastroAlterado(clientes, desde) {
    if (!desde) return [];
    const eventos = [];
    clientes.forEach(c => {
      (c.historico || []).forEach(h => {
        if (new Date(h.data) <= new Date(desde)) return;
        if (h.campo === 'responsavelCS') {
          eventos.push(criarEvento({
            tipo: TIPOS_EVENTO.RESPONSAVEL_ALTERADO,
            severidade: 'media',
            texto: `${c.cadastro.nome} mudou de responsável: ${h.valorAnterior || '—'} → ${h.novoValor || '—'}.`,
            data: h.data,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        } else if (['gerenteContas', 'valorMensal', 'segmento', 'modeloAtendimento'].includes(h.campo)) {
          eventos.push(criarEvento({
            tipo: TIPOS_EVENTO.CADASTRO_ALTERADO,
            severidade: 'baixa',
            texto: `${c.cadastro.nome} teve o cadastro atualizado (${h.campo}).`,
            data: h.data,
            clienteId: c.cadastro.id,
            clienteNome: c.cadastro.nome,
          }));
        }
      });
    });
    return eventos;
  }

  function detectarImportacoes(desde) {
    if (!desde) return [];
    const meta = Storage.getMeta();
    const importacoes = (meta.historicoImportacoes || []).filter(imp => new Date(imp.data) > new Date(desde));
    return importacoes.map(imp => criarEvento({
      tipo: TIPOS_EVENTO.IMPORTACAO_REALIZADA,
      severidade: 'baixa',
      texto: `Uma importação atualizou ${imp.registros} cliente(s) (${imp.arquivo}).`,
      data: imp.data,
      clienteId: null,
      clienteNome: null,
    }));
  }

  // Lista de detectores que compõem o feed. Adicionar uma função aqui é
  // o único passo necessário para incluir uma nova categoria de evento
  // que dependa apenas de (clientes, desde) — ver instruções no topo do
  // arquivo para detectores que precisem de outros parâmetros.
  const DETECTORES = [
    detectarClientesCriticos,
    detectarSinaisRisco,
    detectarFarolAlterado,
    detectarSacs,
    detectarSemContato,
    detectarSemVisita,
    detectarPlanos,
    detectarEstrategicoSemPlano,
    detectarHealthScoreAlterado,
    detectarCadastroAlterado,
    detectarVisitas,
  ];

  /* ==========================================================================
     AGRUPAMENTO E DEDUPLICAÇÃO
     ==========================================================================
     Evita que o mesmo cliente apareça 5 vezes com pequenas variações do
     mesmo tipo de evento — agrupa por (tipo + cliente), mantendo o mais
     severo/recente e anotando quantos eventos foram agrupados. */

  function agruparEventos(eventos) {
    const grupos = new Map();
    eventos.forEach(evt => {
      const chave = `${evt.tipo}::${evt.clienteId || 'geral'}`;
      const existente = grupos.get(chave);
      if (!existente) {
        grupos.set(chave, Object.assign({}, evt, { ocorrencias: 1 }));
      } else {
        existente.ocorrencias++;
        // mantém o evento mais recente como representante do grupo
        if (new Date(evt.data) > new Date(existente.data)) {
          Object.assign(existente, evt, { ocorrencias: existente.ocorrencias });
        }
      }
    });
    return Array.from(grupos.values());
  }

  const ORDEM_SEVERIDADE = { critica: 0, alta: 1, media: 2, baixa: 3, positiva: 4 };

  function ordenarPorPrioridade(eventos) {
    return eventos.sort((a, b) => {
      const pa = PRIORIDADE_POR_TIPO[a.tipo] ?? 99;
      const pb = PRIORIDADE_POR_TIPO[b.tipo] ?? 99;
      if (pa !== pb) return pa - pb;
      const sa = ORDEM_SEVERIDADE[a.severidade] ?? 5;
      const sb = ORDEM_SEVERIDADE[b.severidade] ?? 5;
      if (sa !== sb) return sa - sb;
      return new Date(b.data) - new Date(a.data); // dentro da mesma prioridade/severidade, mais recente primeiro
    });
  }

  /* ==========================================================================
     API PÚBLICA
     ========================================================================== */

  /**
   * Gera o feed de eventos relevantes desde o último acesso, já agrupado,
   * deduplicado e ordenado por prioridade. Não avança o timestamp de
   * último acesso — isso é feito separadamente por `registrarAcesso()`,
   * para que a tela possa mostrar "desde ontem às 18h" antes de marcar
   * a visita atual como o novo "último acesso".
   */
  function gerarFeed(usuario, opts = {}) {
    const clientes = carteiraDoUsuario(usuario);
    const desde = opts.desde !== undefined ? opts.desde : Storage.getUltimoAcessoFeed?.() ?? null;

    let eventos = [];
    DETECTORES.forEach(detector => {
      eventos = eventos.concat(detector(clientes, desde));
    });
    eventos = eventos.concat(detectarImportacoes(desde));

    const agrupados = agruparEventos(eventos);
    const ordenados = ordenarPorPrioridade(agrupados);

    // Limita o tamanho do feed para não virar histórico infinito — pedido
    // explícito de "não transformar o Feed em um histórico infinito".
    const LIMITE_FEED = 30;
    return {
      desde,
      eventos: ordenados.slice(0, LIMITE_FEED),
      totalDetectado: ordenados.length,
    };
  }

  /** Marca "agora" como o último acesso ao Feed. Chamar ao carregar a tela. */
  function registrarAcesso() {
    return Storage.registrarAcessoFeed ? Storage.registrarAcessoFeed() : null;
  }

  return {
    gerarResumoDoDia,
    gerarFeed,
    registrarAcesso,
    acoesRapidasDoEvento,
    TIPOS_EVENTO,
  };
})();
