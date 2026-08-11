/* ==========================================================================
   seed-data-service.js — SeedDataService
   ==========================================================================
   Mecanismo centralizado de carga inicial de dados padrão do produto
   (Seed Data), criado para resolver um problema estrutural real: até esta
   sprint, listas como `catalogoSolucoes` viviam hardcoded dentro de
   `DEFAULT_CONFIG` em `data-service.js`, e o merge usado em `_load()`
   (`Object.assign({}, DEFAULT_CONFIG, _db.config)`) é de nível superior —
   ou seja, se `_db.config.catalogoSolucoes` já existisse (mesmo que só com
   3 itens), os itens novos adicionados a `DEFAULT_CONFIG` no código nunca
   chegavam a quem já tinha um banco salvo. Isso é o motivo pelo qual os
   16 Plugins/Add-ons desta sprint não apareceriam para ninguém que já
   tivesse usado o sistema antes, mesmo depois de atualizar o código.

   Este Service resolve isso com uma mesclagem por identidade (nome
   normalizado), não por substituição de array: cada item padrão só é
   adicionado se um item com o mesmo nome (ignorando acento/caixa) ainda
   não existir E se este seed nunca o tiver introduzido antes. Essa
   segunda condição é essencial: sem ela, um item que o usuário removeu
   deliberadamente (ex: apagou "PIX" do catálogo) reapareceria no próximo
   carregamento, porque "não existe agora" por si só não distingue "nunca
   existiu" de "existiu e foi removido de propósito". O registro de itens
   já aplicados fica em `config._seedAplicado`, por categoria de seed.

   SeedDataService NUNCA acessa localStorage diretamente — consome
   `window.SEED_DEFAULTS` (dados puros, em `data/seed-defaults.js`) e
   `Storage.getConfig()`/`Storage.updateConfig()` para ler e gravar.

   ==========================================================================
   COMO ADICIONAR UMA NOVA CATEGORIA DE DADO PADRÃO NO FUTURO
   ==========================================================================
   1. Adicionar a lista de itens padrão em `data/seed-defaults.js`
      (`window.SEED_DEFAULTS.<novaChave>`).
   2. Escrever uma função `aplicar<Categoria>()` aqui, seguindo o mesmo
      formato de `aplicarCatalogoSolucoes()`: ler o estado atual, comparar
      por identidade (nome normalizado, ou outro campo que faça sentido),
      adicionar só o que faltar, gravar de volta.
   3. Chamar a nova função dentro de `aplicarTodos()`.
   Nenhuma outra parte do sistema precisa saber que a categoria nova
   existe — `DataService` continua chamando só `SeedDataService.aplicarTodos()`.
   ========================================================================== */

const SeedDataService = (() => {

  /**
   * Mescla uma lista de itens padrão a uma lista já existente, sem
   * duplicar (comparação por nome, normalizado) e sem remover ou alterar
   * nenhum item já presente. Para respeitar remoção deliberada do usuário
   * (um item que o seed já aplicou antes e o usuário removeu não deve
   * reaparecer no próximo carregamento), recebe também `jaAplicados` — o
   * conjunto de nomes normalizados que este seed específico já introduziu
   * em algum carregamento anterior. Um item só é adicionado se (a) não
   * existir agora no catálogo, E (b) nunca tiver sido aplicado antes por
   * este seed — a segunda condição é o que impede reintroduzir algo que o
   * usuário decidiu remover.
   *
   * Retorna { lista, jaAplicados: novoConjunto, adicionados } — nunca
   * muta os parâmetros recebidos, para o chamador decidir se persiste.
   */
  function mesclarPorNome(listaAtual, itensPadrao, jaAplicados, criarItem) {
    const nomesExistentes = new Set(listaAtual.map(item => Utils.normalizarNome(item.nome)));
    const nomesJaAplicados = new Set(jaAplicados || []);
    const adicionados = [];
    itensPadrao.forEach(padrao => {
      const nomeNormalizado = Utils.normalizarNome(padrao.nome);
      // já existe agora (original ou já customizado pelo usuário) — não duplica.
      if (nomesExistentes.has(nomeNormalizado)) { nomesJaAplicados.add(nomeNormalizado); return; }
      // não existe agora, mas este seed já o introduziu antes — o usuário
      // removeu de propósito; respeita a remoção, não reintroduz.
      if (nomesJaAplicados.has(nomeNormalizado)) return;
      const novo = criarItem(padrao);
      adicionados.push(novo);
      nomesExistentes.add(nomeNormalizado);
      nomesJaAplicados.add(nomeNormalizado);
    });
    return { lista: [...listaAtual, ...adicionados], jaAplicados: [...nomesJaAplicados], adicionados };
  }

  /**
   * Aplica o Catálogo de Soluções padrão (Serviços, Plugins, Add-ons do
   * ecossistema Lyceum) sobre o catálogo atual, sem duplicar, sem
   * remover customização, e sem reintroduzir itens que o usuário já
   * removeu deliberadamente em algum carregamento anterior. Chamado tanto
   * na primeira execução (catálogo novo) quanto em execuções seguintes —
   * o comportamento de mesclagem é idêntico nos dois casos.
   */
  function aplicarCatalogoSolucoes(catalogoAtual, jaAplicadosAtual) {
    const padrao = (window.SEED_DEFAULTS && window.SEED_DEFAULTS.catalogoSolucoes) || [];
    const { lista, jaAplicados, adicionados } = mesclarPorNome(catalogoAtual || [], padrao, jaAplicadosAtual, (item) => ({
      id: Utils.uid('sol'),
      nome: item.nome,
      categoria: item.categoria,
      ativa: true,
    }));
    if (adicionados.length) {
      console.info(`SeedDataService: ${adicionados.length} solução(ões) padrão adicionada(s) ao catálogo — ${adicionados.map(a => a.nome).join(', ')}.`);
    }
    return { lista, jaAplicados };
  }

  /**
   * Ponto único de entrada, chamado pelo DataService na inicialização.
   * Roda todas as categorias de Seed Data hoje conhecidas — apenas o
   * Catálogo de Soluções nesta sprint, mas o padrão já está pronto para
   * outras categorias (usuários, configurações padrão) sem precisar de
   * mudança na chamada em DataService quando essas forem migradas para
   * aqui (ver nota em `data/seed-defaults.js`).
   *
   * `config._seedAplicado.catalogoSolucoes` guarda os nomes normalizados
   * que este seed já introduziu alguma vez — é o registro que permite
   * diferenciar "nunca existiu" de "existiu e foi removido", sem o qual
   * qualquer remoção do usuário seria desfeita no próximo carregamento.
   */
  function aplicarTodos(config) {
    const seedAplicadoAtual = config._seedAplicado || {};
    const { lista, jaAplicados } = aplicarCatalogoSolucoes(config.catalogoSolucoes, seedAplicadoAtual.catalogoSolucoes);
    return Object.assign({}, config, {
      catalogoSolucoes: lista,
      _seedAplicado: Object.assign({}, seedAplicadoAtual, { catalogoSolucoes: jaAplicados }),
    });
  }

  return { mesclarPorNome, aplicarCatalogoSolucoes, aplicarTodos };
})();
