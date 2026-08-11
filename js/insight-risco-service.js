/* ==========================================================================
   insight-risco-service.js — InsightRiscoService
   ==========================================================================
   Gera insights automáticos a partir dos Sinais de Risco de um cliente ou
   da carteira. Segue o mesmo padrão de `insights.js` (motor de insights
   já existente, baseado em Farol/Health/SACs/Visitas/Planos): aqui a
   fonte é especificamente Sinais de Risco, mas o formato do insight é
   compatível (severidade, texto, detalhe) para que a tela de Insights
   possa combinar as duas fontes sem tratamento especial.

   InsightRiscoService NUNCA acessa DataService/Storage diretamente para
   dados de sinal — consome RiscoService.
   ========================================================================== */

const InsightRiscoService = (() => {

  /**
   * Insights de um cliente específico. Cada função de regra abaixo é
   * independente e testável isoladamente — para adicionar uma nova regra,
   * basta escrever a função e empurrar o resultado (se houver) na lista.
   */
  function gerarInsightsCliente(cliente) {
    const insights = [];
    const ativos = RiscoService.listarAtivosPorCliente(cliente);
    if (!ativos.length) return insights;

    const nome = cliente.cadastro.nome;
    const criticos = ativos.filter(s => s.gravidade === 'Crítica');
    const comercial = ativos.filter(s => s.categoria === 'Comercial');

    // 1. Cliente possui múltiplos sinais ativos.
    if (ativos.length >= 3) {
      insights.push({
        tipo: 'multiplos_sinais_ativos',
        severidade: 'alta',
        texto: `${nome} possui ${ativos.length} sinais de risco ativos simultaneamente.`,
        detalhe: ativos.map(s => s.categoria).join(', '),
      });
    }

    // 2. Cliente possui mais de um sinal crítico.
    if (criticos.length >= 2) {
      insights.push({
        tipo: 'multiplos_sinais_criticos',
        severidade: 'alta',
        texto: `${nome} possui ${criticos.length} sinais de risco críticos em aberto.`,
        detalhe: criticos.map(s => s.tipo || s.categoria).join(', '),
      });
    }

    // 3. Cliente estratégico com risco elevado.
    if (cliente.cadastro.segmento === 'Estratégico' && criticos.length > 0) {
      insights.push({
        tipo: 'estrategico_risco_elevado',
        severidade: 'alta',
        texto: `${nome} é cliente estratégico e possui sinal de risco crítico.`,
        detalhe: criticos[0].tipo || criticos[0].categoria,
      });
    }

    // 4. Cliente sem plano de ação mesmo possuindo risco.
    const semPlanoVinculado = ativos.filter(s => !s.planoAcaoId);
    const planosAtivos = (cliente.planos || []).filter(p => p.status !== 'Concluído');
    if (semPlanoVinculado.length > 0 && planosAtivos.length === 0) {
      insights.push({
        tipo: 'risco_sem_plano',
        severidade: 'media',
        texto: `${nome} possui sinal de risco ativo, mas não tem plano de ação em andamento.`,
        detalhe: '',
      });
    }

    // 5. Cliente com risco comercial sem visita recente.
    if (comercial.length > 0) {
      const diasSemVisita = Insights.diasSemVisita(cliente);
      const cadenciaEsperada = Health.CADENCIA_DIAS[cliente.cadastro.modeloAtendimento] || 180;
      if (diasSemVisita === null || diasSemVisita > cadenciaEsperada) {
        insights.push({
          tipo: 'risco_comercial_sem_visita',
          severidade: 'alta',
          texto: `${nome} tem sinal de risco comercial e está sem visita recente.`,
          detalhe: comercial[0].tipo || comercial[0].categoria,
        });
      }
    }

    // 6. Cliente com sinais de risco e oportunidade comercial simultaneamente.
    // Não implementado: o módulo de Oportunidades CS ainda não existe no
    // sistema (ver ROADMAP.md — dependência registrada, não implementada
    // nesta sprint). Quando existir, adicionar aqui a regra comparando
    // RiscoService.listarAtivosPorCliente(cliente) com as oportunidades
    // ativas do mesmo cliente.

    return insights;
  }

  /**
   * Insights agregados de toda a carteira (mesmo formato usado por
   * Insights.gerarInsightsCarteira, para a tela de Insights poder juntar
   * as duas fontes numa única lista ordenada).
   */
  function gerarInsightsCarteira(clientes) {
    let todos = [];
    clientes.forEach(c => {
      gerarInsightsCliente(c).forEach(i => {
        todos.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome, origem: 'risco' }, i));
      });
    });
    const ordemSeveridade = { critica: 0, alta: 1, media: 2, baixa: 3 };
    todos.sort((a, b) => (ordemSeveridade[a.severidade] ?? 4) - (ordemSeveridade[b.severidade] ?? 4));
    return todos;
  }

  return { gerarInsightsCliente, gerarInsightsCarteira };
})();
