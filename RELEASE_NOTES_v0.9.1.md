# Release Notes — Farol v0.9.1

**Sprint: Mecanismo de Seed Data — carga inicial de dados padrão**

Esta versão cria um mecanismo centralizado para que o Farol nasça já preparado com os dados que fazem sentido em qualquer instalação, porque foi concebido especificamente para o ecossistema Lyceum.

---

## Novidades

### Catálogo de Soluções completo desde o primeiro acesso
O Catálogo de Soluções, introduzido na v0.8.0, tinha apenas 3 Serviços cadastrados. Agora nasce com os 19 itens padrão do ecossistema Lyceum:

- **Serviços**: Sustentação, Banco de Horas, Apoio Operação.
- **Plugins**: Boleto Registrado, Cartão, PIX, Nota Fiscal, Assinatura Eletrônica, Diploma, Chatbot.
- **Add-ons**: Integração GED, Cobrafix, Plataforma Vaga de Emprego, Acervo, App Aluno, CRM, Integração LMS/Integração AVA, Plataforma A, Biblioteca.

### Funciona também para quem já usa o Farol
Se você já tinha o Farol aberto antes desta versão, os itens novos aparecem automaticamente no seu Catálogo na próxima vez que abrir o sistema — sem precisar resetar nada e sem apagar nenhuma solução que você já tenha cadastrado ou personalizado.

### Suas escolhas são respeitadas
- Se você já tinha cadastrado uma solução própria, ela continua exatamente como estava.
- **Se você remover um dos itens padrão**, ele não vai voltar a aparecer sozinho depois — a remoção é definitiva, do mesmo jeito que qualquer outra decisão sua no sistema.
- Nenhum item é duplicado, mesmo que você abra o sistema várias vezes.

## Limitações conhecidas

- Esta versão cobriu apenas o Catálogo de Soluções. Usuários padrão e configurações padrão (como os pesos do Health Score) continuam sendo carregados pelo mecanismo antigo — a base já está pronta para trazê-los para este novo mecanismo no futuro, mas isso ainda não foi feito.
- A categoria "Macrofuncionalidade" do Catálogo não recebeu nenhum item padrão nesta versão — continua disponível para cadastro manual.
- Todas as limitações registradas nas versões anteriores continuam válidas.

## Próximos passos

- Avaliar migrar usuários padrão e configurações padrão (pesos do Health Score, domínios) para este mesmo mecanismo.
- Popular a categoria "Macrofuncionalidade" com itens reais, se fizer sentido para o produto.

---

*Farol v0.9.1 — Mecanismo de Seed Data.*
