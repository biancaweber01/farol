/* ==========================================================================
   column-matcher.js — ColumnMatcher
   ==========================================================================
   Camada de RECONHECIMENTO da Sincronização de Dados Mestres (importação
   robusta a diferentes formatos de planilha). Resolve uma pergunta só:
   "dada esta lista de nomes de coluna, qual delas corresponde ao campo X?"
   — nunca decide o que fazer com o valor encontrado (isso é Camada 2/3,
   dentro de `js/importador.js`).

   Por que um módulo próprio, separado do Importador: este mesmo problema
   (reconhecer algo com variação de grafia/abreviação) já foi resolvido
   uma vez no projeto, para nomes de CLIENTE (`MatchingService`). Este
   módulo aplica o mesmo espírito — camadas de estratégia, confiança
   crescente, nunca decidir sozinho quando a confiança for baixa demais —
   para nomes de COLUNA, um domínio diferente (nomes de coluna são curtos,
   mais fáceis de colidir por acaso, então o limiar de tolerância aqui é
   mais estrito do que o usado para nomes de cliente).

   ESTRATÉGIAS, em ordem de confiança decrescente (a primeira que encontrar
   uma coluna vence — não busca "a melhor entre todas", busca "a primeira
   suficientemente confiável"):

   1. EXATA — nome da coluna, normalizado, é idêntico a um nome canônico.
   2. SINGULAR/PLURAL — mesmo que exata, ignorando um "s" final. Resolve
      "Serviço" vs. "Serviços" sem precisar listar as duas formas.
   3. SUBSTRING — o nome da coluna contém um dos nomes canônicos (ou
      vice-versa). Era a única estratégia do importador antes desta
      sprint; mantida como uma camada, não como a única forma.
   4. FUZZY — similaridade textual alta (Levenshtein, via
      `MatchingService.similaridade`), para variações não previstas
      (abreviações como "Qtde" em vez de "Qtd"). Limiar mais estrito que
      o usado para nomes de cliente, de propósito.

   Cada match retorna a coluna encontrada, a estratégia que decidiu, e a
   confiança — isso alimenta o diagnóstico detalhado ao usuário (ver
   `js/importador.js`, `gerarDiagnostico()`), sem precisar de nenhum
   rastreamento adicional.

   Este módulo é puro: não lê planilha, não conhece o modelo de cliente,
   não grava nada. Só compara texto.
   ========================================================================== */

const ColumnMatcher = (() => {

  // Mais estrito que MatchingService.LIMIAR_AUTOMATICO (0.84) — nomes de
  // coluna são curtos, então a mesma distância de edição representa uma
  // fração maior da string, e o risco de colisão por acaso é maior.
  const LIMIAR_FUZZY = 0.88;

  function normalizar(str) {
    return Utils.normalizarNome(String(str || ''));
  }

  /** Remove um "s" final simples — cobre a maioria dos casos reais de
   * plural em português sem precisar de uma lista de regras gramaticais. */
  function singularizar(str) {
    return str.endsWith('s') && str.length > 1 ? str.slice(0, -1) : str;
  }

  /**
   * Encontra, entre `colunas` (nomes de coluna da planilha), a que melhor
   * corresponde a algum dos `nomesCanonicos` de um campo. Devolve:
   *   { coluna, estrategia, confianca } — quando encontra
   *   null — quando nenhuma estratégia encontrou correspondência aceitável
   *
   * `excluir`: nomes de coluna já atribuídos a outro campo nesta mesma
   * planilha, para não serem capturados de novo por um campo diferente
   * (ex: "Modelo de Atendimento" já resolvido para um campo não deve
   * também virar o match de "Modelo" só porque contém a palavra).
   */
  function encontrarColuna(colunas, nomesCanonicos, excluir = []) {
    const disponiveis = colunas.filter(c => !excluir.includes(c));
    const canonicosNormalizados = nomesCanonicos.map(normalizar);

    // 1. Exata
    for (const col of disponiveis) {
      if (canonicosNormalizados.includes(normalizar(col))) {
        return { coluna: col, estrategia: 'exata', confianca: 1 };
      }
    }

    // 2. Singular/plural
    for (const col of disponiveis) {
      const colSingular = singularizar(normalizar(col));
      if (canonicosNormalizados.some(c => singularizar(c) === colSingular)) {
        return { coluna: col, estrategia: 'singular_plural', confianca: 0.97 };
      }
    }

    // 3. Substring — duas direções, com critérios diferentes:
    //    (a) a COLUNA contém o canônico inteiro (ex: coluna "Gerente de
    //        Contas Responsável" contém o canônico "Gerente de Contas") —
    //        sinal forte, sempre aceito.
    //    (b) o CANÔNICO contém a coluna (ex: coluna abreviada "GC" dentro
    //        do canônico "Gerente de Contas") — só aceito se a coluna
    //        cobrir uma fração mínima do canônico (>= 40% do tamanho),
    //        para não deixar uma coluna curta qualquer ("Modelo") ser
    //        engolida por um canônico bem mais longo e semanticamente
    //        diferente ("Modelo de Atendimento") só por conter a palavra.
    //        Este achado é real: sem o critério de proporção, "Modelo"
    //        era capturado por "Modelo de Atendimento" antes de chegar
    //        à sua própria definição de campo — confirmado por teste.
    for (const col of disponiveis) {
      const colNorm = normalizar(col);
      if (!colNorm) continue;
      const bateDirecaoA = canonicosNormalizados.some(c => c && colNorm.includes(c));
      const bateDirecaoB = canonicosNormalizados.some(c => c && colNorm.length / c.length >= 0.4 && c.includes(colNorm));
      if (bateDirecaoA || bateDirecaoB) {
        return { coluna: col, estrategia: 'substring', confianca: 0.9 };
      }
    }

    // 4. Fuzzy — só chega aqui se nada acima resolveu
    let melhor = null;
    disponiveis.forEach(col => {
      const colNorm = normalizar(col);
      canonicosNormalizados.forEach(c => {
        const score = MatchingService.similaridade(colNorm, c);
        if (score >= LIMIAR_FUZZY && (!melhor || score > melhor.confianca)) {
          melhor = { coluna: col, estrategia: 'fuzzy', confianca: score };
        }
      });
    });
    return melhor;
  }

  return { encontrarColuna, normalizar, singularizar, LIMIAR_FUZZY };
})();
