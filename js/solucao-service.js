/* ==========================================================================
   solucao-service.js — SolucaoService
   ==========================================================================
   Regras de negócio do Catálogo de Soluções (Sprint v0.8.0 — Evolução da
   Página do Cliente). Uma "Solução" representa qualquer item que um
   cliente pode ter contratado: um serviço (Sustentação, Banco de Horas,
   Apoio Operação) ou uma solução de produto (Macrofuncionalidade, Plugin,
   Add-on). O pedido original tratava "Serviços Contratados" e "Soluções
   Contratadas" como dois cards separados — são o mesmo conceito estrutural
   (um item de catálogo, cadastrável em Configurações, vinculável ao
   cliente), diferenciados apenas pela categoria. Um único catálogo evita
   duplicar a mesma tela/Service duas vezes.

   O catálogo vive em `config.catalogoSolucoes` (lista global, a mesma para
   todos os clientes — cadastrar uma solução nova a torna disponível
   automaticamente para qualquer cliente, sem alteração de código, exatamente
   como pedido). Cada cliente guarda apenas os IDs das soluções que possui,
   em dois campos (`servicosContratados`, `solucoesContratadas`), separados
   só para a tela poder exibir "Serviços" e "Soluções" em cards distintos —
   ambos apontam para o mesmo catálogo.

   SolucaoService NUNCA acessa localStorage diretamente — toda persistência
   passa por `Storage.getConfig()`/`Storage.updateConfig()` (config já é
   território do DataService desde a Fatia 3).
   ========================================================================== */

const SolucaoService = (() => {

  const CATEGORIA_SERVICO = 'Serviço';

  /* ---------- Catálogo (Configurações) ---------- */

  function listarCatalogo() {
    return Storage.getConfig().catalogoSolucoes || [];
  }

  function listarCatalogoAtivo() {
    return listarCatalogo().filter(s => s.ativa);
  }

  function listarPorCategoria(categoria) {
    return listarCatalogoAtivo().filter(s => s.categoria === categoria);
  }

  /** Serviços (categoria "Serviço") e demais soluções (as outras 3 categorias), já separados — o que a tela do cliente precisa para os dois cards distintos. */
  function listarServicos() {
    return listarPorCategoria(CATEGORIA_SERVICO);
  }

  function listarSolucoesProduto() {
    return listarCatalogoAtivo().filter(s => s.categoria !== CATEGORIA_SERVICO);
  }

  function obterPorId(id) {
    return listarCatalogo().find(s => s.id === id) || null;
  }

  function validar(dados, idsExistentesExceto) {
    const erros = [];
    if (!dados.nome || !dados.nome.trim()) erros.push('Nome é obrigatório.');
    if (!dados.categoria) erros.push('Categoria é obrigatória.');
    const nomeNormalizado = (dados.nome || '').trim().toLowerCase();
    const duplicado = listarCatalogo().some(s => s.nome.trim().toLowerCase() === nomeNormalizado && s.id !== idsExistentesExceto);
    if (duplicado) erros.push('Já existe uma solução com esse nome no catálogo.');
    return erros;
  }

  function criar(dados) {
    const erros = validar(dados, null);
    if (erros.length) return { sucesso: false, erros };
    const nova = {
      id: Utils.uid('sol'),
      nome: dados.nome.trim(),
      categoria: dados.categoria,
      ativa: dados.ativa !== undefined ? dados.ativa : true,
    };
    const catalogo = [...listarCatalogo(), nova];
    Storage.updateConfig({ catalogoSolucoes: catalogo });
    return { sucesso: true, solucao: nova };
  }

  function atualizar(id, patch) {
    const atual = obterPorId(id);
    if (!atual) return { sucesso: false, erros: ['Solução não encontrada.'] };
    const erros = validar(Object.assign({}, atual, patch), id);
    if (erros.length) return { sucesso: false, erros };
    const catalogo = listarCatalogo().map(s => s.id === id ? Object.assign({}, s, patch) : s);
    Storage.updateConfig({ catalogoSolucoes: catalogo });
    return { sucesso: true, solucao: obterPorId(id) };
  }

  function ativar(id) { return atualizar(id, { ativa: true }); }
  function desativar(id) { return atualizar(id, { ativa: false }); }

  function remover(id) {
    const catalogo = listarCatalogo().filter(s => s.id !== id);
    Storage.updateConfig({ catalogoSolucoes: catalogo });
    // Nota: não remove o vínculo de clientes que já possuem esta solução —
    // a tela do cliente resolve o vínculo por ID e trata "não encontrado
    // no catálogo" ao exibir (mesmo padrão já usado com IDs de outras
    // entidades). Isso preserva o histórico de "o cliente teve isso
    // contratado", em vez de apagar silenciosamente.
    return true;
  }

  /* ---------- Vínculo com o cliente ---------- */

  function idsContratados(cliente) {
    return [...(cliente.cadastro.servicosContratados || []), ...(cliente.cadastro.solucoesContratadas || [])];
  }

  function servicosDoCliente(cliente) {
    const ids = cliente.cadastro.servicosContratados || [];
    return ids.map(id => obterPorId(id)).filter(Boolean);
  }

  function solucoesDoCliente(cliente) {
    const ids = cliente.cadastro.solucoesContratadas || [];
    return ids.map(id => obterPorId(id)).filter(Boolean);
  }

  function solucoesDoClientePorCategoria(cliente) {
    const solucoes = solucoesDoCliente(cliente);
    const porCategoria = {};
    solucoes.forEach(s => {
      porCategoria[s.categoria] = porCategoria[s.categoria] || [];
      porCategoria[s.categoria].push(s);
    });
    return porCategoria;
  }

  function possuiSolucao(cliente, solucaoId) {
    return idsContratados(cliente).includes(solucaoId);
  }

  return {
    CATEGORIA_SERVICO,
    listarCatalogo, listarCatalogoAtivo, listarPorCategoria, listarServicos, listarSolucoesProduto,
    obterPorId, validar, criar, atualizar, ativar, desativar, remover,
    idsContratados, servicosDoCliente, solucoesDoCliente, solucoesDoClientePorCategoria, possuiSolucao,
  };
})();
