/* ==========================================================================
   dashboard-risco-service.js — DashboardRiscoService
   ==========================================================================
   Agregações de Sinais de Risco para exibição em Dashboard e Dashboard
   Executivo. Consome RiscoService (nunca acessa DataService/Storage
   diretamente para dados de sinal) — mantém a mesma separação de
   responsabilidade das telas: aqui só existe agregação/contagem, a regra
   de negócio de ciclo de vida do sinal vive em RiscoService.
   ========================================================================== */

const DashboardRiscoService = (() => {

  /**
   * Painel completo de indicadores de Sinais de Risco para uma lista de
   * clientes (a tela decide se é a carteira toda ou a carteira pessoal).
   */
  function gerarPainel(clientes) {
    const todosAtivos = RiscoService.listarTodosAtivos(clientes);

    const clientesComSinalAtivo = clientes.filter(c => RiscoService.possuiSinalAtivo(c));

    const porCategoria = {};
    const porGravidade = { 'Baixa': 0, 'Média': 0, 'Alta': 0, 'Crítica': 0 };
    const porStatus = { 'Identificado': 0, 'Em acompanhamento': 0, 'Resolvido': 0, 'Encerrado sem ação': 0 };
    const porTipo = {};

    let totalResolvidos = 0;
    let totalEmAcompanhamento = 0;

    clientes.forEach(c => {
      RiscoService.listarPorCliente(c).forEach(s => {
        porStatus[s.status] = (porStatus[s.status] || 0) + 1;
        if (s.status === 'Resolvido') totalResolvidos++;
        if (s.status === 'Em acompanhamento') totalEmAcompanhamento++;
        if (RiscoService.estaAtivo(s)) {
          porCategoria[s.categoria] = (porCategoria[s.categoria] || 0) + 1;
          porGravidade[s.gravidade] = (porGravidade[s.gravidade] || 0) + 1;
          if (s.tipo) porTipo[s.tipo] = (porTipo[s.tipo] || 0) + 1;
        }
      });
    });

    const rankingTipos = Object.keys(porTipo)
      .map(tipo => ({ tipo, quantidade: porTipo[tipo] }))
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 10);

    const rankingClientesPorQtdSinais = clientes
      .map(c => ({ cliente: c, quantidade: RiscoService.listarAtivosPorCliente(c).length }))
      .filter(x => x.quantidade > 0)
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 10);

    return {
      totalClientesComSinalAtivo: clientesComSinalAtivo.length,
      totalSinaisAtivos: todosAtivos.length,
      porCategoria,
      porGravidade,
      porStatus,
      totalResolvidos,
      totalEmAcompanhamento,
      rankingTipos,
      rankingClientesPorQtdSinais,
      tempoMedioResolucaoDias: RiscoService.tempoMedioResolucaoDias(clientes),
    };
  }

  /**
   * Evolução mensal da quantidade de sinais identificados, agrupada pelo
   * mês de criação (criadoEm) — não depende de snapshot mensal do
   * cliente, já que sinais de risco têm timestamp próprio e podem surgir
   * em qualquer momento, diferente do Farol/Health Score.
   */
  function evolucaoMensal(clientes, meses) {
    return meses.map(mes => {
      let identificados = 0;
      let resolvidos = 0;
      clientes.forEach(c => {
        RiscoService.listarPorCliente(c).forEach(s => {
          const mesCriacao = (s.criadoEm || '').slice(0, 7);
          if (mesCriacao === mes) identificados++;
          if (mesCriacao === mes && s.status === 'Resolvido') resolvidos++;
        });
      });
      return { mes, identificados, resolvidos };
    });
  }

  return { gerarPainel, evolucaoMensal };
})();
