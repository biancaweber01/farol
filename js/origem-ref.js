/* ==========================================================================
   origem-ref.js — Padrão de referência de origem entre entidades
   ==========================================================================
   Preparação arquitetural registrada na revisão pré-v0.7.0 (item de Alta
   Prioridade #1): toda entidade que nascer a partir de outra deve
   armazenar sua origem no mesmo formato, em vez de cada módulo inventar
   seu próprio campo de referência solto (o precedente frágil era
   `sinalRisco.planoAcaoId`: um ID sem tipo associado, que só funciona
   porque só existe um tipo possível de origem hoje).

   Formato padrão, usado por qualquer entidade que precise apontar para
   onde ela nasceu:

     origem: {
       tipo: 'visita' | 'sac' | 'plano' | 'sinalRisco' | 'reuniao' | 'outro',
       id: string | null,
     }

   `tipo: 'outro'` cobre origens que não são sub-coleções do cliente (ex:
   criada manualmente, sem vínculo). Quando não há origem alguma, o valor
   correto é `null` (a propriedade inteira), não um objeto com campos vazios.

   Este arquivo não é um Service de domínio — é um utilitário puro,
   sem estado e sem acesso a DataService/Storage. Ele não decide QUANDO uma
   entidade deve ter origem (isso é regra de negócio de cada Service), só
   padroniza COMO essa referência é criada e lida, para que Oportunidades,
   Timeline, Preparação para Reuniões, Cliente 360° e módulos futuros usem
   exatamente o mesmo formato.

   ==========================================================================
   COMO USAR EM UM SERVICE NOVO (ex: futuro OportunidadeService)
   ==========================================================================
     const origem = OrigemRef.criar('visita', visitaId);
     // ... grava `origem` no objeto da nova entidade

   ==========================================================================
   MIGRAÇÃO EM ENTIDADES JÁ EXISTENTES (Sinal de Risco)
   ==========================================================================
   `sinalRisco.planoAcaoId` NÃO foi removido nem renomeado — a tela
   `riscos.js` continua lendo/escrevendo exatamente esse campo, sem
   qualquer alteração. `RiscoService` passou a preencher também
   `sinalRisco.origem` (novo campo, em paralelo) sempre que `planoAcaoId`
   estiver presente, usando este utilitário. Isso "prepara a base" sem
   quebrar nada: o campo antigo continua sendo a fonte real para a tela
   atual, e o novo campo padronizado já existe para quem quiser consumi-lo
   (ex: uma futura Timeline reescrita com o padrão de detectores, ou o
   próprio Cliente 360°), sem exigir migração de dados no futuro.
   ========================================================================== */

const OrigemRef = (() => {

  const TIPOS_VALIDOS = ['visita', 'sac', 'plano', 'sinalRisco', 'anotacao', 'documento', 'reuniao', 'oportunidade', 'outro'];

  /**
   * Cria uma referência de origem no formato padrão. Devolve `null` se
   * não houver id (nada a referenciar) — nunca um objeto com `id: null`
   * solto, para que `if (entidade.origem)` seja sempre a forma correta de
   * checar "esta entidade tem origem conhecida?".
   */
  function criar(tipo, id) {
    if (!id) return null;
    if (!TIPOS_VALIDOS.includes(tipo)) {
      console.warn(`OrigemRef.criar: tipo "${tipo}" não está na lista de tipos conhecidos (${TIPOS_VALIDOS.join(', ')}). Criando mesmo assim — atualize TIPOS_VALIDOS se este for um tipo legítimo novo.`);
    }
    return { tipo, id };
  }

  function valida(origem) {
    return !!(origem && typeof origem === 'object' && origem.tipo && origem.id);
  }

  /**
   * Resolve a origem para o registro real, dado um cliente (onde vivem as
   * sub-coleções) e a referência. Cada tipo sabe em qual sub-coleção
   * procurar — isso mantém o "como resolver" centralizado aqui, em vez de
   * cada tela reimplementar o mesmo switch.
   */
  function resolver(cliente, origem) {
    if (!valida(origem) || !cliente) return null;
    const colecaoPorTipo = {
      visita: 'visitas', sac: 'sacs', plano: 'planos',
      sinalRisco: 'sinaisRisco', anotacao: 'anotacoes', documento: 'documentos',
    };
    const colecao = colecaoPorTipo[origem.tipo];
    if (!colecao || !cliente[colecao]) return null;
    return cliente[colecao].find(item => item.id === origem.id) || null;
  }

  /** Rótulo amigável do tipo, para exibição em tela (ex: badge "Originado de: Visita"). */
  function labelTipo(tipo) {
    const labels = {
      visita: 'Visita', sac: 'SAC', plano: 'Plano de Ação', sinalRisco: 'Sinal de Risco',
      anotacao: 'Anotação', documento: 'Documento', reuniao: 'Reunião',
      oportunidade: 'Oportunidade', outro: 'Outro',
    };
    return labels[tipo] || tipo;
  }

  return { TIPOS_VALIDOS, criar, valida, resolver, labelTipo };
})();
