/* ==========================================================================
   matching-service.js — MatchingService
   ==========================================================================
   Serviço de identificação de clientes ao importar dados de uma fonte
   externa (planilha hoje; futuramente também o DataSync). Resolve "esta
   linha da planilha corresponde a qual cliente já cadastrado, se algum?"
   em etapas de confiança decrescente, nunca criando um cliente novo
   quando a resposta correta é "sim, é este que já existe" — e nunca
   fundindo dois clientes diferentes só por parecerem parecidos.

   ETAPAS (nesta ordem, cada uma só é tentada se a anterior não decidiu):

   1. ALIAS já resolvido manualmente (AliasService) — confiança 100%.
      Toda vez que um conflito é resolvido à mão, o vínculo é memorizado
      aqui, então a próxima importação com o mesmo nome de origem nunca
      mais pergunta de novo.

   2. NOME NORMALIZADO (Utils.normalizarNome) — confiança 95%.
      Remove acento, pontuação e espaços duplicados. Resolve variações
      como "Beneficência Portuguesa" vs "Beneficencia Portuguesa".

   3. FUZZY MATCHING (Levenshtein + prefixo/substring) — confiança
      variável (75-90% quando decide automaticamente).
      Resolve nomes truncados/abreviados como "CPV" vs "CPV Educacional".
      Se a similaridade cair numa faixa intermediária (zona cinzenta) ou
      houver mais de um candidato plausível, NÃO decide sozinho — devolve
      o caso como conflito para revisão manual.

   Este módulo é puro: não lê nem grava em Storage/DataService. Recebe a
   lista de clientes já carregada e devolve um resultado estruturado. Isso
   é deliberado para que o futuro DataSync (fora do escopo desta fatia)
   possa reutilizar exatamente esta lógica sem depender de como os dados
   chegam até aqui.
   ========================================================================== */

const MatchingService = (() => {

  // Abaixo deste valor de similaridade, nem vale considerar candidato.
  const LIMIAR_MINIMO = 0.55;
  // A partir deste valor, aplica automaticamente sem perguntar.
  const LIMIAR_AUTOMATICO = 0.84;
  // Entre LIMIAR_MINIMO e LIMIAR_AUTOMATICO: zona cinzenta -> conflito.

  /* ---------- Distância de Levenshtein e similaridade normalizada (0 a 1) ---------- */

  function distanciaLevenshtein(a, b) {
    if (a === b) return 0;
    const la = a.length, lb = b.length;
    if (la === 0) return lb;
    if (lb === 0) return la;

    let anterior = new Array(lb + 1);
    let atual = new Array(lb + 1);
    for (let j = 0; j <= lb; j++) anterior[j] = j;

    for (let i = 1; i <= la; i++) {
      atual[0] = i;
      for (let j = 1; j <= lb; j++) {
        const custo = a[i - 1] === b[j - 1] ? 0 : 1;
        atual[j] = Math.min(
          anterior[j] + 1,      // remoção
          atual[j - 1] + 1,     // inserção
          anterior[j - 1] + custo // substituição
        );
      }
      [anterior, atual] = [atual, anterior];
    }
    return anterior[lb];
  }

  function similaridade(a, b) {
    if (a === b) return 1;
    if (!a.length && !b.length) return 1;
    const dist = distanciaLevenshtein(a, b);
    const maiorTamanho = Math.max(a.length, b.length);
    return maiorTamanho === 0 ? 1 : 1 - dist / maiorTamanho;
  }

  // Cobre especificamente o padrão "nome truncado/abreviado": um nome é
  // prefixo do outro (ou está contido nele) e cobre uma fração relevante
  // do nome mais longo. "cpv" é prefixo de "cpv educacional" e cobre 3/14
  // caracteres — pouco por tamanho absoluto, mas é a palavra inicial
  // inteira, então tratamos como sinal forte combinado com a similaridade.
  function ehPrefixoOuSubstring(a, b) {
    const [menor, maior] = a.length <= b.length ? [a, b] : [b, a];
    if (!menor) return false;
    return maior.startsWith(menor) || maior.includes(' ' + menor) || maior.includes(menor + ' ');
  }

  function calcularScore(nomeOrigemNormalizado, nomeCandidatoNormalizado) {
    const sim = similaridade(nomeOrigemNormalizado, nomeCandidatoNormalizado);
    const prefixo = ehPrefixoOuSubstring(nomeOrigemNormalizado, nomeCandidatoNormalizado);
    // Nomes truncados têm baixa similaridade de Levenshtein pura (muitos
    // caracteres "faltando"), mas o sinal de prefixo/substring é muito
    // forte para esse padrão específico — por isso soma um bônus.
    const score = prefixo ? Math.max(sim, 0.85) : sim;
    return { score, sim, prefixo };
  }

  /* ==========================================================================
     API PÚBLICA
     ========================================================================== */

  /**
   * Tenta identificar, para um nome vindo de uma fonte externa, qual
   * cliente já cadastrado ele representa.
   *
   * @param {string} nomeOrigem - nome exatamente como veio da planilha/fonte.
   * @param {Array} clientes - lista de clientes já cadastrados (cada um com .cadastro.nome).
   * @param {Array} aliases - lista de aliases já resolvidos manualmente
   *        (formato: [{ nomeOrigemNormalizado, clienteId }]).
   * @returns {{
   *   status: 'match_automatico' | 'conflito' | 'novo',
   *   metodo: 'alias' | 'nome_normalizado' | 'fuzzy' | 'nenhum',
   *   cliente: cliente|null,
   *   confianca: number,           // 0-100
   *   candidatos: Array<{cliente, score}>  // preenchido quando status === 'conflito'
   * }}
   */
  function encontrarCliente(nomeOrigem, clientes, aliases) {
    const nomeNormalizado = Utils.normalizarNome(nomeOrigem);
    if (!nomeNormalizado) {
      return { status: 'novo', metodo: 'nenhum', cliente: null, confianca: 0, candidatos: [] };
    }

    // Etapa 1: alias já resolvido manualmente. Vence qualquer heurística,
    // porque representa uma decisão humana já confirmada para este par.
    const aliasEncontrado = (aliases || []).find(a => a.nomeOrigemNormalizado === nomeNormalizado);
    if (aliasEncontrado) {
      const cliente = clientes.find(c => c.cadastro.id === aliasEncontrado.clienteId);
      if (cliente) {
        return { status: 'match_automatico', metodo: 'alias', cliente, confianca: 100, candidatos: [] };
      }
      // Alias apontava para um cliente que não existe mais (foi removido) —
      // ignora o alias órfão e segue para as próximas etapas normalmente.
    }

    // Etapa 2: nome normalizado — igualdade exata após remover acento/pontuação/espaços.
    const porNomeNormalizado = clientes.find(c => Utils.normalizarNome(c.cadastro.nome) === nomeNormalizado);
    if (porNomeNormalizado) {
      return { status: 'match_automatico', metodo: 'nome_normalizado', cliente: porNomeNormalizado, confianca: 95, candidatos: [] };
    }

    // Etapa 3: fuzzy matching. Calcula o score de todos os clientes ativos
    // e decide com base no melhor candidato (e no quão distante o segundo
    // melhor está, para não escolher automaticamente quando há ambiguidade
    // real entre dois clientes parecidos).
    const candidatos = clientes
      .map(c => {
        const { score } = calcularScore(nomeNormalizado, Utils.normalizarNome(c.cadastro.nome));
        return { cliente: c, score };
      })
      .filter(x => x.score >= LIMIAR_MINIMO)
      .sort((a, b) => b.score - a.score);

    if (!candidatos.length) {
      return { status: 'novo', metodo: 'nenhum', cliente: null, confianca: 0, candidatos: [] };
    }

    const melhor = candidatos[0];
    const segundo = candidatos[1];
    // Ambíguo se o segundo colocado está muito próximo do primeiro (não dá
    // para escolher automaticamente entre dois candidatos quase iguais).
    const ambiguo = segundo && (melhor.score - segundo.score) < 0.08;

    if (melhor.score >= LIMIAR_AUTOMATICO && !ambiguo) {
      return {
        status: 'match_automatico', metodo: 'fuzzy', cliente: melhor.cliente,
        confianca: Math.round(melhor.score * 100), candidatos: [],
      };
    }

    // Zona cinzenta ou ambíguo: não decide sozinho, mas também não cria
    // um cliente novo sem perguntar — registra como conflito para revisão.
    return {
      status: 'conflito', metodo: 'fuzzy', cliente: null,
      confianca: Math.round(melhor.score * 100),
      candidatos: candidatos.slice(0, 5),
    };
  }

  return { encontrarCliente, similaridade, distanciaLevenshtein, LIMIAR_MINIMO, LIMIAR_AUTOMATICO };
})();
