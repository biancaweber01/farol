/* ==========================================================================
   health.js — Motor de Health Score
   ==========================================================================
   Cada componente devolve uma nota de 0 a 100 com lógica própria de
   gravidade (não é apenas "quanto maior, melhor" linear — leva em conta
   criticidade, tempo em aberto, tendência e cadência esperada do cliente).
   O score final é a média ponderada pelos pesos configuráveis, mas o que
   torna isso "inteligente" é como cada nota individual é calculada.
   ========================================================================== */

const Health = (() => {

  const CADENCIA_DIAS = {
    'High Touch': 60,
    'Mid Touch': 120,
    'Low Touch': 180,
    'Tech Touch': 365,
  };

  const FREQ_CONTATO_DIAS = {
    'Mensal': 30,
    'Trimestral': 90,
    'Semestral': 180,
    'Anual': 365,
  };

  function clamp(n, min = 0, max = 100) { return Math.max(min, Math.min(max, n)); }

  /* ---------- Componentes individuais (0-100, quanto maior melhor) ---------- */

  function scoreFinanceiro(cliente) {
    // Posição relativa do valor mensal frente à carteira toda (percentil)
    const todos = Storage.getClientes().map(c => c.cadastro.valorMensal || 0).sort((a, b) => a - b);
    const v = cliente.cadastro.valorMensal || 0;
    if (!todos.length) return 50;
    const idx = todos.findIndex(x => x >= v);
    const percentil = idx < 0 ? 100 : (idx / todos.length) * 100;
    // Não é so "quanto maior melhor" puro: cliente pequeno não é "não saudável" por ser pequeno,
    // então usamos uma curva suavizada (percentil pesa 60%, base fixa 40%)
    return clamp(percentil * 0.6 + 40);
  }

  function scoreInfluencia(cliente) {
    const seg = cliente.cadastro.segmento;
    if (seg === 'Estratégico') return 100;
    if (seg === 'Revelante') return 65;
    return 45; // Operacional — não é "ruim", só pesa menos criticidade automática
  }

  function scoreSacs(cliente) {
    const sacsAbertos = (cliente.sacs || []).filter(s => s.status !== 'Encerrado' && s.status !== 'Resolvido');
    if (sacsAbertos.length === 0) return 100;

    let penalidade = 0;
    sacsAbertos.forEach(s => {
      const dias = Utils.daysBetween(s.dataAbertura) || 0;
      let base = 8; // penalidade base por SAC aberto
      if (s.prioridade === 'Crítica') base = 25;
      else if (s.prioridade === 'Alta') base = 16;
      else if (s.prioridade === 'Média') base = 10;

      // Agrava com o tempo em aberto
      if (dias > 60) base *= 2.2;
      else if (dias > 30) base *= 1.6;
      else if (dias > 15) base *= 1.2;

      penalidade += base;
    });
    return clamp(100 - penalidade);
  }

  function scoreVisita(cliente) {
    const ultimaVisita = [...(cliente.visitas || [])].sort((a, b) => new Date(b.data) - new Date(a.data))[0];
    const cadenciaEsperada = CADENCIA_DIAS[cliente.cadastro.modeloAtendimento] || 180;

    if (!ultimaVisita) {
      // Sem visita nenhuma registrada — severidade depende do modelo de atendimento
      return cliente.cadastro.modeloAtendimento === 'Tech Touch' ? 70 : 40;
    }
    const dias = Utils.daysBetween(ultimaVisita.data) || 0;
    const razao = dias / cadenciaEsperada;
    if (razao <= 0.5) return 100;
    if (razao <= 1) return 80;
    if (razao <= 1.5) return 55;
    if (razao <= 2) return 30;
    return 10;
  }

  function scoreContato(cliente) {
    const anotacoesOuVisitas = [
      ...(cliente.anotacoes || []).map(a => a.data),
      ...(cliente.visitas || []).map(v => v.data),
    ].sort((a, b) => new Date(b) - new Date(a));
    const freqEsperada = FREQ_CONTATO_DIAS[cliente.cadastro.frequenciaContato] || 180;

    if (!anotacoesOuVisitas.length) return 50;
    const dias = Utils.daysBetween(anotacoesOuVisitas[0]) || 0;
    const razao = dias / freqEsperada;
    if (razao <= 0.5) return 100;
    if (razao <= 1) return 80;
    if (razao <= 1.5) return 55;
    if (razao <= 2) return 30;
    return 15;
  }

  function scoreProximaAcao(snap) {
    if (!snap || !snap.proximaAcao) return 40;
    if (snap.proximaAcaoData) {
      const dias = Utils.daysBetween(snap.proximaAcaoData);
      if (dias > 0) return 20; // vencida
      return 90;
    }
    return 65; // existe ação definida, mas sem prazo cadastrado
  }

  function scoreFarol(cliente, snap, snapAnterior) {
    const mapa = { 'Verde': 100, 'Amarelo': 60, 'Vermelho': 25, 'Crítico': 5 };
    if (!snap) return 60;
    let base = mapa[snap.farol] ?? 60;
    // Tendência: se piorou em relação ao mês anterior, penaliza mais forte
    if (snapAnterior) {
      const ordem = ['Verde', 'Amarelo', 'Vermelho', 'Crítico'];
      const atualIdx = ordem.indexOf(snap.farol);
      const anteriorIdx = ordem.indexOf(snapAnterior.farol);
      if (atualIdx > anteriorIdx) base = clamp(base - 15); // piorou
      else if (atualIdx < anteriorIdx) base = clamp(base + 10); // melhorou
    }
    return base;
  }

  function scorePlanoAcao(cliente) {
    const planos = cliente.planos || [];
    if (!planos.length) return 60; // não ter plano não é necessariamente ruim
    const abertos = planos.filter(p => p.status !== 'Concluído');
    if (!abertos.length) return 100;

    let penalidade = 0;
    abertos.forEach(p => {
      const prazoVencido = p.prazo && Utils.daysBetween(p.prazo) > 0;
      let base = 5;
      if (p.prioridade === 'Alta') base = 12;
      if (prazoVencido) base += 20;
      penalidade += base;
    });
    return clamp(100 - penalidade);
  }

  /* ---------- Cálculo final ---------- */

  function calcular(cliente, mesKey) {
    const config = Storage.getConfig();
    const pesos = config.pesosHealthScore;
    const snap = mesKey ? Storage.getSnapshot(cliente, mesKey) : Storage.getUltimoSnapshot(cliente);
    const snapAnterior = snap ? Storage.getSnapshotAnterior(cliente, snap.mes) : null;

    const componentes = {
      financeiro: scoreFinanceiro(cliente),
      influencia: scoreInfluencia(cliente),
      sacs: scoreSacs(cliente),
      visita: scoreVisita(cliente),
      contato: scoreContato(cliente),
      proximaAcao: scoreProximaAcao(snap),
      farol: scoreFarol(cliente, snap, snapAnterior),
      planoAcao: scorePlanoAcao(cliente),
    };

    const somaPesos = Object.keys(componentes).reduce((acc, k) => acc + (pesos[k] || 0), 0) || 1;
    let total = 0;
    Object.keys(componentes).forEach(k => {
      total += componentes[k] * (pesos[k] || 0);
    });
    const score = clamp(Math.round(total / somaPesos));

    return { score, componentes, snap, snapAnterior };
  }

  function classificar(score) {
    if (score >= 76) return 'Saudável';
    if (score >= 51) return 'Atenção';
    if (score >= 26) return 'Risco';
    return 'Crítico';
  }

  /* ---------- Evolução histórica (baseada nos snapshots mensais) ---------- */

  function evolucaoMensal(cliente) {
    const ordenados = [...cliente.snapshots].sort((a, b) => a.mes.localeCompare(b.mes));
    return ordenados.map(snap => {
      const { score } = calcular(cliente, snap.mes);
      return { mes: snap.mes, score, farol: snap.farol, riscoChurn: snap.riscoChurn };
    });
  }

  function tendencia(cliente) {
    const evo = evolucaoMensal(cliente);
    if (evo.length < 2) return 'estavel';
    const ultimo = evo[evo.length - 1].score;
    const anterior = evo[evo.length - 2].score;
    if (ultimo > anterior + 2) return 'melhorou';
    if (ultimo < anterior - 2) return 'piorou';
    return 'estavel';
  }

  function quedaConsecutiva(cliente) {
    // retorna quantos meses consecutivos (terminando no mais recente) o score caiu
    const evo = evolucaoMensal(cliente);
    let count = 0;
    for (let i = evo.length - 1; i > 0; i--) {
      if (evo[i].score < evo[i - 1].score) count++;
      else break;
    }
    return count;
  }

  return {
    calcular, classificar, evolucaoMensal, tendencia, quedaConsecutiva,
    scoreFinanceiro, scoreInfluencia, scoreSacs, scoreVisita, scoreContato,
    scoreProximaAcao, scoreFarol, scorePlanoAcao,
    CADENCIA_DIAS, FREQ_CONTATO_DIAS,
  };
})();
