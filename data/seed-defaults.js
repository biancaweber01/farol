/* ==========================================================================
   data/seed-defaults.js — Dados padrão de carga inicial (Seed Data)
   ==========================================================================
   Diferente de `data/seed.js` (dados extraídos da planilha real de
   clientes, gerados, não editados à mão), este arquivo guarda dados
   PADRÃO DO PRODUTO: valores que fazem sentido existir em qualquer
   instalação do Farol, porque o Farol foi concebido especificamente para
   o ecossistema Lyceum — não dados específicos de uma carteira de
   clientes.

   Consumido por `js/seed-data-service.js`, que decide QUANDO e COMO cada
   lista abaixo é aplicada (nunca duplicando, nunca sobrescrevendo
   customização do usuário) — este arquivo só guarda O QUE, nunca a lógica
   de quando aplicar.

   Para adicionar uma nova categoria de dado padrão no futuro (ex: modelos
   de e-mail padrão, tags padrão), siga o mesmo formato: uma nova constante
   `window.SEED_DEFAULTS.<nome>`, e uma função correspondente em
   `SeedDataService` que sabe mesclá-la sem duplicar.
   ========================================================================== */

window.SEED_DEFAULTS = {

  // Catálogo de Soluções — Serviços, Plugins e Add-ons padrão do
  // ecossistema Lyceum. Populado a partir da lista oficial fornecida na
  // sprint de Seed Data (v0.9.1). A categoria "Serviço" já existia desde a
  // v0.8.0 (Sustentação, Banco de Horas, Apoio Operação) — repetida aqui
  // porque o mecanismo de Seed Data precisa ser a única fonte de verdade
  // sobre o catálogo padrão; `DEFAULT_CONFIG` em data-service.js deixa de
  // ter a lista hardcoded e passa a delegar para este arquivo.
  catalogoSolucoes: [
    // Serviços
    { nome: 'Sustentação', categoria: 'Serviço' },
    { nome: 'Banco de Horas', categoria: 'Serviço' },
    { nome: 'Apoio Operação', categoria: 'Serviço' },
    // Plugins
    { nome: 'Boleto Registrado', categoria: 'Plugin' },
    { nome: 'Cartão', categoria: 'Plugin' },
    { nome: 'PIX', categoria: 'Plugin' },
    { nome: 'Nota Fiscal', categoria: 'Plugin' },
    { nome: 'Assinatura Eletrônica', categoria: 'Plugin' },
    { nome: 'Diploma', categoria: 'Plugin' },
    { nome: 'Chatbot', categoria: 'Plugin' },
    // Add-ons
    { nome: 'Integração GED', categoria: 'Add-on' },
    { nome: 'Cobrafix', categoria: 'Add-on' },
    { nome: 'Plataforma Vaga de Emprego', categoria: 'Add-on' },
    { nome: 'Acervo', categoria: 'Add-on' },
    { nome: 'App Aluno', categoria: 'Add-on' },
    { nome: 'CRM', categoria: 'Add-on' },
    { nome: 'Integração LMS / Integração AVA', categoria: 'Add-on' },
    { nome: 'Plataforma A', categoria: 'Add-on' },
    { nome: 'Biblioteca', categoria: 'Add-on' },
  ],

  // Usuários e configurações padrão continuam vivendo em data-service.js
  // (SEED_USUARIOS, DEFAULT_CONFIG) por ora — não foram movidos para este
  // arquivo nesta sprint, para manter o escopo restrito ao Catálogo de
  // Soluções, conforme pedido. O ROADMAP registra a extração completa
  // desses dois para este mecanismo como melhoria futura (ver seção de
  // limitações no CHANGELOG desta sprint).

};
