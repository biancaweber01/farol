# Manual Rápido — Farol v0.5.0 Preview

Guia rápido para começar a usar o Farol. Este não é um manual completo — é um ponto de partida para a versão Preview.

---

## Como abrir a aplicação

1. Extraia a pasta do Farol em qualquer lugar do seu computador.
2. Dê duplo clique no arquivo **`index.html`** (ou abra pelo navegador — funciona bem em Chrome, Edge e Firefox).
3. Pronto — o Farol abre direto na tela "Minha Carteira", já com os dados da carteira carregados.

Não é necessário internet, instalar nada ou configurar servidor. Tudo roda localmente no seu navegador.

## Como importar uma planilha

1. No menu lateral, clique em **Importar**.
2. Escolha o **mês de referência** (o mês ao qual os dados do farol/risco daquela planilha se referem).
3. Clique em **Escolher arquivo** e selecione sua planilha (`.xlsx` ou `.csv`).
4. O Farol mostra um resumo prévio: quantos clientes serão reconhecidos automaticamente, quantos são novos e quantos precisam da sua confirmação.
5. Clique em **Processar importação**.
6. Se algum cliente gerar dúvida (por exemplo, um nome abreviado ou diferente do cadastrado), o Farol mostra os dados da planilha e do cliente candidato lado a lado, para você decidir: "É este cliente", "É um cliente novo" ou "Decidir depois".
7. Ao final, aparece um resumo com clientes atualizados, novos, conflitos e pendências.

**O Farol nunca cria um cliente duplicado por conta própria** — qualquer caso de dúvida real é levado para você decidir antes de qualquer gravação.

## Como atualizar clientes

- **Pela Carteira**: clique no cliente na tabela, depois em **Editar cadastro**, altere os campos desejados e salve.
- **Reimportando a planilha**: se a planilha trouxer valores atualizados (valor mensal, gerente, farol, etc.), basta importar de novo — o Farol reconhece o cliente já existente e atualiza os dados automaticamente.

## Como registrar visitas

1. Abra a página do cliente e vá na aba **Visitas** (ou use o menu lateral **Visitas** para escolher o cliente primeiro).
2. Clique em **Registrar visita** / **Nova visita**.
3. Preencha data, tipo, modalidade, participantes, objetivo e o resumo da visita.
4. Salve — a visita aparece imediatamente na lista e na Timeline do cliente.

## Como registrar SACs

1. Abra a página do cliente e vá na aba **SACs** (ou use o menu lateral **SACs**).
2. Clique em **Novo SAC**.
3. Preencha título, descrição, prioridade, responsável, datas e impacto.
4. Salve — o número do SAC é gerado automaticamente e ele aparece na lista.

## Como criar planos de ação

1. Abra a página do cliente e vá na aba **Plano de Ação** (ou use o menu lateral **Plano de Ação**).
2. Clique em **Novo plano** / **Novo plano de ação**.
3. Preencha título, descrição, responsável, prazo e prioridade.
4. Salve — o plano aparece na lista, e você pode adicionar comentários e atualizar o percentual de progresso depois.

## Como realizar backup

1. No menu lateral, clique em **Configurações**.
2. Vá na aba **Dados e Backup**.
3. Clique em **Exportar backup** — um arquivo `.json` com toda a base (clientes, visitas, SACs, planos, histórico) será baixado.
4. Guarde esse arquivo em um lugar seguro (ex: Google Drive, OneDrive).

**Recomendação:** faça backup regularmente, especialmente antes de importar uma planilha grande ou fazer alterações importantes.

## Como restaurar backup

1. No menu lateral, clique em **Configurações → Dados e Backup**.
2. Em "Restaurar backup", clique em **Escolher arquivo** e selecione o arquivo `.json` do backup.
3. Clique em **Restaurar**.
4. A base é substituída pelo conteúdo do backup escolhido.

⚠️ **Atenção:** restaurar um backup substitui todos os dados atuais pelos dados do arquivo. Se quiser manter o estado atual, exporte um backup antes de restaurar outro.

---

## Onde ficam os meus dados?

Tudo o que você faz no Farol (editar cliente, registrar visita, importar planilha) é salvo automaticamente no navegador do computador que você está usando. Isso significa:

- Os dados continuam lá mesmo se você fechar e abrir o navegador de novo.
- Os dados **não são compartilhados automaticamente** entre computadores diferentes — se quiser levar seus dados para outro computador, use o backup (exportar num computador, importar no outro).

## Precisa de ajuda?

Esta é uma versão Preview em avaliação interna. Qualquer dúvida, comportamento inesperado ou sugestão, reporte para o responsável pelo projeto.
