/* ==========================================================================
   insights.js — Motor de Insights automáticos (regras determinísticas)
   ==========================================================================
   Gera, por cliente e para a carteira toda, alertas com texto redigido
   ("Einstein apresentou queda no Health Score pelo 2º mês consecutivo...")
   a partir de regras que leem histórico, SACs, visitas, planos e farol.
   ========================================================================== */

const Insights = (() => {

  function diasSemVisita(cliente) {
    const ultima = [...(cliente.visitas || [])].sort((a, b) => new Date(b.data) - new Date(a.data))[0];
    return ultima ? Utils.daysBetween(ultima.data) : null;
  }

  function diasSemContato(cliente) {
    const datas = [
      ...(cliente.anotacoes || []).map(a => a.data),
      ...(cliente.visitas || []).map(v => v.data),
    ].sort((a, b) => new Date(b) - new Date(a));
    return datas.length ? Utils.daysBetween(datas[0]) : null;
  }

  function sacsCriticosAbertos(cliente) {
    return (cliente.sacs || []).filter(s => s.status !== 'Encerrado' && s.status !== 'Resolvido' && s.prioridade === 'Crítica');
  }

  function sacsVencidos(cliente) {
    return (cliente.sacs || []).filter(s => s.status !== 'Encerrado' && s.status !== 'Resolvido' && s.dataPrevisao && Utils.daysBetween(s.dataPrevisao) > 0);
  }

  function planosVencidos(cliente) {
    return (cliente.planos || []).filter(p => p.status !== 'Concluído' && p.prazo && Utils.daysBetween(p.prazo) > 0);
  }

  /* ---------- Geração de insight por cliente (regras -> texto) ---------- */

  function gerarInsightsCliente(cliente) {
    const insights = [];
    const { score } = Health.calcular(cliente);
    const tendencia = Health.tendencia(cliente);
    const quedas = Health.quedaConsecutiva(cliente);
    const ultimoSnap = Storage.getUltimoSnapshot(cliente);
    const nome = cliente.cadastro.nome;
    const dSemVisita = diasSemVisita(cliente);
    const dSemContato = diasSemContato(cliente);
    const criticos = sacsCriticosAbertos(cliente);
    const vencidosSac = sacsVencidos(cliente);
    const planosAtrasados = planosVencidos(cliente);
    const cadenciaEsperada = Health.CADENCIA_DIAS[cliente.cadastro.modeloAtendimento] || 180;

    // 1. Queda consecutiva de Health Score
    if (quedas >= 2) {
      insights.push({
        tipo: 'queda_score',
        severidade: 'alta',
        texto: `${nome} apresentou queda no Health Score pelo ${quedas}º mês consecutivo.`,
        detalhe: montarDetalheQueda(cliente, criticos, dSemVisita),
      });
    } else if (tendencia === 'piorou') {
      insights.push({
        tipo: 'piora_score',
        severidade: 'media',
        texto: `${nome} teve queda no Health Score no último mês.`,
        detalhe: ultimoSnap?.motivos ? `Principal motivo apontado: ${ultimoSnap.motivos}.` : '',
      });
    } else if (tendencia === 'melhorou') {
      insights.push({
        tipo: 'melhora_score',
        severidade: 'positiva',
        texto: `${nome} apresentou melhora no Health Score no último mês.`,
        detalhe: '',
      });
    }

    // 2. Farol crítico/vermelho com risco alto/crítico
    if (ultimoSnap && (ultimoSnap.farol === 'Vermelho' || ultimoSnap.farol === 'Crítico') && (ultimoSnap.riscoChurn === 'Alto' || ultimoSnap.riscoChurn === 'Crítico')) {
      insights.push({
        tipo: 'risco_churn',
        severidade: 'alta',
        texto: `${nome} está classificado com risco de churn ${ultimoSnap.riscoChurn.toLowerCase()} e farol ${ultimoSnap.farol.toLowerCase()}.`,
        detalhe: 'Recomenda-se agendar reunião executiva e revisar plano de ação.',
      });
    }

    // 3. Sem visita há muito tempo
    if (dSemVisita !== null && dSemVisita > cadenciaEsperada * 1.3) {
      insights.push({
        tipo: 'sem_visita',
        severidade: dSemVisita > cadenciaEsperada * 2 ? 'alta' : 'media',
        texto: `${nome} está sem visita há ${dSemVisita} dias (cadência esperada: ${cadenciaEsperada} dias).`,
        detalhe: 'Recomenda-se agendar visita presencial ou online no curto prazo.',
      });
    } else if (dSemVisita === null && cliente.cadastro.modeloAtendimento !== 'Tech Touch') {
      insights.push({
        tipo: 'nunca_visitado',
        severidade: 'media',
        texto: `${nome} não possui nenhuma visita registrada no sistema.`,
        detalhe: '',
      });
    }

    // 4. Sem contato recente
    if (dSemContato !== null && dSemContato > 60) {
      insights.push({
        tipo: 'sem_contato',
        severidade: dSemContato > 120 ? 'alta' : 'media',
        texto: `${nome} está sem nenhum registro de contato há ${dSemContato} dias.`,
        detalhe: '',
      });
    }

    // 5. SACs críticos
    if (criticos.length > 0) {
      insights.push({
        tipo: 'sacs_criticos',
        severidade: 'alta',
        texto: `${nome} possui ${criticos.length} SAC${criticos.length > 1 ? 's' : ''} crítico${criticos.length > 1 ? 's' : ''} em aberto.`,
        detalhe: criticos.map(s => `${s.numero} (${Utils.daysBetween(s.dataAbertura)} dias aberto)`).join(', '),
      });
    }

    // 6. SACs vencidos (previsão passada)
    if (vencidosSac.length > 0) {
      insights.push({
        tipo: 'sacs_vencidos',
        severidade: 'media',
        texto: `${nome} tem ${vencidosSac.length} SAC${vencidosSac.length > 1 ? 's' : ''} com prazo de previsão vencido.`,
        detalhe: '',
      });
    }

    // 7. Estratégico sem plano de ação, em farol ruim
    if (cliente.cadastro.segmento === 'Estratégico' && ultimoSnap && (ultimoSnap.farol === 'Vermelho' || ultimoSnap.farol === 'Crítico')) {
      const planosAtivos = (cliente.planos || []).filter(p => p.status !== 'Concluído');
      if (planosAtivos.length === 0) {
        insights.push({
          tipo: 'estrategico_sem_plano',
          severidade: 'alta',
          texto: `${nome} é cliente estratégico em farol ${ultimoSnap.farol.toLowerCase()}, mas não possui plano de ação aberto.`,
          detalhe: 'Recomenda-se criar plano de ação formal com prazos e responsáveis definidos.',
        });
      }
    }

    // 8. Planos de ação vencidos
    if (planosAtrasados.length > 0) {
      insights.push({
        tipo: 'plano_vencido',
        severidade: 'media',
        texto: `${nome} possui ${planosAtrasados.length} plano${planosAtrasados.length > 1 ? 's' : ''} de ação com prazo vencido.`,
        detalhe: planosAtrasados.map(p => p.titulo).join(', '),
      });
    }

    // 9. Maior faturamento (destaque, não risco) — marcado externamente no ranking, aqui não duplicamos

    return insights;
  }

  function montarDetalheQueda(cliente, criticos, dSemVisita) {
    const partes = [];
    if (criticos.length > 0) partes.push(`${criticos.length} SAC${criticos.length > 1 ? 's' : ''} crítico${criticos.length > 1 ? 's' : ''}`);
    if (dSemVisita !== null && dSemVisita > 30) partes.push(`ausência de visita nos últimos ${dSemVisita} dias`);
    if (partes.length === 0) return 'Recomenda-se revisão da situação do cliente.';
    return `Foram identificados ${partes.join(' e ')}. Recomenda-se agendar reunião executiva.`;
  }

  /* ---------- Resumo executivo por cliente (para o botão "Analisar Cliente") ---------- */

  function analisarCliente(cliente) {
    const { score, componentes, snap } = Health.calcular(cliente);
    const classificacao = Health.classificar(score);
    const tendencia = Health.tendencia(cliente);
    const clienteInsights = gerarInsightsCliente(cliente);

    const pontosPositivos = [];
    const pontosCriticos = [];

    if (componentes.financeiro > 70) pontosPositivos.push('Representa parcela relevante da receita da carteira.');
    if (componentes.visita > 75) pontosPositivos.push('Cadência de visitas dentro do esperado para o modelo de atendimento.');
    if (componentes.sacs === 100) pontosPositivos.push('Nenhum SAC em aberto atualmente.');
    if (componentes.planoAcao === 100) pontosPositivos.push('Planos de ação em dia, sem pendências vencidas.');
    if (tendencia === 'melhorou') pontosPositivos.push('Health Score em recuperação no último mês.');
    if (snap && snap.farol === 'Verde') pontosPositivos.push('Farol atual verde, sem sinais de insatisfação relevantes.');

    if (componentes.sacs < 50) pontosCriticos.push('Volume ou criticidade de SACs abertos impactando fortemente a saúde da conta.');
    if (componentes.visita < 40) pontosCriticos.push('Cliente há muito tempo sem visita presencial ou online.');
    if (componentes.contato < 40) pontosCriticos.push('Ausência de contato recente registrado.');
    if (componentes.proximaAcao < 40) pontosCriticos.push('Próxima ação não definida ou vencida.');
    if (componentes.planoAcao < 50) pontosCriticos.push('Planos de ação com prazos vencidos ou alta prioridade em aberto.');
    if (tendencia === 'piorou') pontosCriticos.push('Health Score em queda no último mês.');
    if (snap && (snap.farol === 'Vermelho' || snap.farol === 'Crítico')) pontosCriticos.push(`Farol atual ${snap.farol.toLowerCase()}, com risco de churn ${snap.riscoChurn?.toLowerCase() || 'não classificado'}.`);

    if (pontosPositivos.length === 0) pontosPositivos.push('Sem destaques positivos relevantes identificados no momento.');
    if (pontosCriticos.length === 0) pontosCriticos.push('Nenhum ponto crítico identificado no momento.');

    const acoesSugeridas = [];
    if (componentes.visita < 55) acoesSugeridas.push('Agendar visita (presencial ou online) no curto prazo.');
    if (componentes.sacs < 60) acoesSugeridas.push('Priorizar tratativa dos SACs em aberto, especialmente os críticos.');
    if (componentes.planoAcao < 60) acoesSugeridas.push('Revisar e atualizar plano de ação, ajustando prazos vencidos.');
    if (snap && (snap.farol === 'Vermelho' || snap.farol === 'Crítico')) acoesSugeridas.push('Agendar reunião executiva com a liderança do cliente.');
    if (acoesSugeridas.length === 0) acoesSugeridas.push('Manter cadência atual de acompanhamento.');

    const resumo = montarResumoExecutivo(cliente, score, classificacao, snap, tendencia);
    const emailSugerido = montarEmailSugerido(cliente, snap);
    const planoSugerido = montarPlanoSugerido(cliente, componentes);

    return {
      score, classificacao, tendencia,
      resumo, pontosPositivos, pontosCriticos,
      riscoChurn: snap?.riscoChurn || 'Não classificado',
      acoesSugeridas, emailSugerido, planoSugerido,
      insights: clienteInsights,
    };
  }

  function montarResumoExecutivo(cliente, score, classificacao, snap, tendencia) {
    const nome = cliente.cadastro.nome;
    const seg = cliente.cadastro.segmento?.toLowerCase() || 'operacional';
    let texto = `${nome} é um cliente ${seg} com Health Score atual de ${score} (${classificacao.toLowerCase()}).`;
    if (snap) {
      texto += ` No último mês registrado, o farol está ${snap.farol?.toLowerCase() || 'não classificado'} e o risco de churn foi avaliado como ${snap.riscoChurn?.toLowerCase() || 'não classificado'}.`;
    }
    if (tendencia === 'piorou') texto += ' A tendência recente é de piora, o que demanda atenção próxima.';
    else if (tendencia === 'melhorou') texto += ' A tendência recente é de melhora, sinal positivo de que as ações tomadas estão funcionando.';
    else texto += ' A situação permanece estável em relação ao mês anterior.';
    return texto;
  }

  function montarEmailSugerido(cliente, snap) {
    const nome = cliente.cadastro.nome;
    const situacao = snap && (snap.farol === 'Vermelho' || snap.farol === 'Crítico')
      ? 'gostaríamos de entender melhor os pontos que têm gerado desconforto e alinhar um plano de ação conjunto'
      : 'gostaríamos de agendar um momento para revisar como está a experiência com a nossa solução';
    return `Assunto: Alinhamento sobre a parceria — ${nome}\n\nOlá,\n\nEspero que esteja tudo bem. Estamos passando por aqui para dar continuidade ao acompanhamento da conta e ${situacao}.\n\nVocê teria disponibilidade nos próximos dias para uma conversa rápida?\n\nFico à disposição.\n\nAtenciosamente,\n${Storage.getConfig().usuarioAtual}`;
  }

  function montarPlanoSugerido(cliente, componentes) {
    const acoes = [];
    if (componentes.sacs < 60) acoes.push({ titulo: 'Revisar e priorizar SACs em aberto', prazo: 7 });
    if (componentes.visita < 55) acoes.push({ titulo: 'Agendar visita de acompanhamento', prazo: 15 });
    if (componentes.planoAcao < 60) acoes.push({ titulo: 'Atualizar plano de ação com novos prazos', prazo: 5 });
    if (componentes.contato < 50) acoes.push({ titulo: 'Registrar contato de check-in com o cliente', prazo: 3 });
    if (acoes.length === 0) acoes.push({ titulo: 'Manter cadência atual de acompanhamento', prazo: 30 });
    return acoes;
  }

  /* ---------- Insights agregados da carteira (para tela de Insights / Dashboard) ---------- */

  function gerarInsightsCarteira() {
    const clientes = Storage.getClientes().filter(c => c.cadastro.ativo);
    let todos = [];
    clientes.forEach(c => {
      const clienteInsights = gerarInsightsCliente(c);
      clienteInsights.forEach(i => todos.push(Object.assign({ clienteId: c.cadastro.id, clienteNome: c.cadastro.nome }, i)));
    });

    const ordemSeveridade = { alta: 0, media: 1, positiva: 2 };
    todos.sort((a, b) => (ordemSeveridade[a.severidade] ?? 3) - (ordemSeveridade[b.severidade] ?? 3));
    return todos;
  }

  function topMaiorFaturamento(n = 10) {
    return [...Storage.getClientes()]
      .filter(c => c.cadastro.ativo)
      .sort((a, b) => (b.cadastro.valorMensal || 0) - (a.cadastro.valorMensal || 0))
      .slice(0, n);
  }

  function topMaiorRisco(n = 10) {
    const scored = Storage.getClientes().filter(c => c.cadastro.ativo).map(c => {
      const { score } = Health.calcular(c);
      return { cliente: c, score };
    });
    scored.sort((a, b) => a.score - b.score);
    return scored.slice(0, n).map(x => x.cliente);
  }

  return {
    gerarInsightsCliente, analisarCliente, gerarInsightsCarteira,
    diasSemVisita, diasSemContato, sacsCriticosAbertos, sacsVencidos, planosVencidos,
    topMaiorFaturamento, topMaiorRisco,
  };
})();
