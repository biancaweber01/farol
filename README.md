# Farol — Central de Gestão Customer Success

Sistema completo de gestão de carteira de Customer Success. Funciona 100% localmente, sem
servidor, sem backend e sem conexão com a internet.

**Versão atual: v0.5.0 Preview** — primeira versão candidata para demonstração interna.
Veja `RELEASE_NOTES_v0.5.0.md` para novidades, melhorias e limitações conhecidas desta versão,
e `MANUAL_RAPIDO_v0.5.0.md` para um guia rápido de uso.

## Como usar

1. Extraia esta pasta em qualquer lugar do seu computador.
2. Dê duplo clique em **`index.html`** (ou abra pelo navegador: Chrome, Edge ou Firefox).
3. Pronto — o sistema já carrega com os clientes da base inicial.

Não é necessário instalar nada, rodar `npm install` ou ter internet. Todas as bibliotecas
(Chart.js, SheetJS, PapaParse, Font Awesome) já estão dentro da pasta `assets/`.

## Onde ficam os seus dados

Tudo o que você editar, criar ou importar fica salvo automaticamente no **localStorage do seu
navegador** (uma espécie de banco de dados local do próprio Chrome/Edge/Firefox). Isso significa:

- Os dados **persistem** entre sessões — pode fechar e abrir o navegador que os dados continuam lá.
- Os dados ficam **atrelados ao navegador e ao computador** onde você abriu o arquivo. Se abrir o
  mesmo `index.html` em outro computador ou em modo anônimo, ele volta a mostrar apenas os dados
  originais da base inicial (o seed).
- Por isso, é importante fazer **backups regulares**: vá em **Configurações → Dados e Backup →
  Exportar backup**. Isso baixa um `.json` com tudo (clientes, visitas, SACs, planos, histórico).
  Guarde esse arquivo — ele pode ser restaurado depois em **Restaurar backup**, inclusive em outro
  computador.

## Estrutura do projeto

```
/index.html                → arquivo principal, abra este
/css/style.css              → design system completo (modo claro/escuro)
/js/
  utils.js                  → utilitários gerais (formatação, DOM, normalização de texto)
  data-service.js           → DataService: porta única de leitura/gravação de dados
  cliente-service.js        → regras de negócio de Cliente
  visita-service.js / sac-service.js / plano-service.js / anotacao-service.js / documento-service.js
                             → regras de negócio de cada sub-coleção do cliente
  configuracoes-service.js  → regras de negócio de configurações, metadados e filtros favoritos
  alias-service.js          → aliases de clientes (memoriza resoluções manuais de importação)
  matching-service.js       → identificação de clientes em múltiplas etapas (alias, nome
                               normalizado, fuzzy matching), usado pela importação
  storage.js                → fachada de compatibilidade sobre os Services (não acessa
                               localStorage diretamente — ver ROADMAP.md)
  health.js                 → motor de Health Score
  insights.js                → motor de insights automáticos (regras)
  clientes.js                → Visão da Carteira + Página do Cliente
  dashboard.js               → Minha Carteira, Dashboard, Dashboard Executivo
  visitas.js / sacs.js / planos.js → telas operacionais
  timeline.js / agenda.js / farol.js
  health-ui.js / insights-ui.js / analise-ia.js
  relatorios.js / importador.js / configuracoes.js
  app.js                     → shell, roteador, sidebar, busca global
  modal.js                   → utilitário de modal
/data/seed.js                → dados extraídos da planilha original (carga inicial)
/assets/                     → bibliotecas vendorizadas (Chart.js, SheetJS, PapaParse, Font Awesome)
```

Para entender a arquitetura de Services em camadas (DataService → Services de domínio → telas),
veja `ROADMAP.md`.

## Importando uma nova versão da planilha

Vá em **Importar**, escolha o mês de referência e selecione o arquivo `.xlsx` ou `.csv` atualizado.
O sistema:
- Identifica clientes já cadastrados por nome (mesmo com acentos, abreviações ou pequenas
  diferenças de grafia) e **nunca cria um cliente duplicado**;
- Casos ambíguos são levados para sua confirmação, lado a lado, antes de qualquer gravação;
- Atualiza clientes existentes com os dados da planilha;
- Cria um **novo snapshot mensal** de Farol/Risco/Descrição, preservando todo o histórico anterior;
- Mostra um resumo completo ao final (atualizados, novos, conflitos, resolvidos e pendentes).

## Restaurando os dados originais

Se quiser voltar exatamente ao estado inicial (dados puros da base, sem nenhuma edição sua),
vá em **Configurações → Dados e Backup → Restaurar dados originais da planilha**.

## Sobre o botão "✨ Analisar Cliente"

Gera um resumo executivo, pontos positivos/críticos, risco de churn, próximas ações sugeridas,
e-mail sugerido e plano de ação sugerido — tudo por **regras determinísticas locais**, sem
chamada a nenhuma IA externa. Não há custo, não precisa de chave de API, e funciona 100% offline.

## Documentação do projeto

- `RELEASE_NOTES_v0.5.0.md` — novidades, melhorias, correções e limitações desta versão.
- `CHECKLIST_TESTES_v0.5.0.md` — roteiro de validação funcional completo.
- `MANUAL_RAPIDO_v0.5.0.md` — guia rápido de uso do dia a dia.
- `CHANGELOG.md` — histórico completo de todas as alterações do projeto.
- `ROADMAP.md` — arquitetura, próximas etapas planejadas e limitações conhecidas.
