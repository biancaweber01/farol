# Release Notes — Farol v0.5.0 Preview

**Central de Gestão Customer Success**

Esta é a primeira versão candidata para demonstração interna do Projeto Farol. O foco desta versão foi refinamento, consistência visual e experiência de uso — não foram adicionadas funcionalidades novas nem alteradas regras de negócio.

---

## Novidades

- **Identidade visual própria**: a aplicação agora se chama **Farol**, com subtítulo "Central de Gestão Customer Success" e numeração de versão (v0.5.0 Preview) visível no rodapé da barra lateral.
- **Nova tela "Sobre"**, dentro de Configurações, com a identidade do produto, versão, quantidade de clientes na base e uma descrição do que o Farol faz.

## Melhorias

- **Abas de navegação padronizadas em toda a aplicação** (Configurações, Agenda, Perfil do Cliente): removida uma borda cinza indesejada que aparecia nos botões de aba, deixando o visual mais limpo e consistente com o padrão do produto.
- **Ícone da seção "Relatórios" corrigido** na barra lateral — não estava sendo exibido.
- **Segmento "Relevante" exibido corretamente** em toda a interface (badges, filtros, formulários e configurações). O dado interno da planilha original permanece inalterado; apenas a forma como é mostrado na tela foi ajustada.
- **Estados vazios de tabela mais limpos**: as telas de Visitas, Plano de Ação e SACs não mostram mais o cabeçalho de colunas "flutuando" sozinho quando não há nenhum registro — agora aparece só a mensagem de estado vazio, de forma mais clara.
- **Cards de Insights sem repetição de texto**: o nome do cliente não aparece mais duplicado (uma vez no título, outra vez no rodapé do card); foi adicionado um indicador visual de que o card é clicável.
- **Seleção de arquivo padronizada em português**: as telas de Importação e Restaurar Backup usam agora um botão "Escolher arquivo" com o nome do arquivo selecionado, em vez do controle nativo do navegador em inglês ("Choose File / No file chosen").
- **Nome dos arquivos de backup atualizado** para refleter a nova identidade do produto (`backup_farol_AAAA-MM-DD.json`).

## Correções

- Ícone quebrado no menu lateral (seção Relatórios).
- Borda visual indesejada em todos os componentes de abas do sistema.
- Inconsistência estrutural nos estados vazios de três telas (Visitas, Plano de Ação, SACs).

## Limitações conhecidas

- **Dados de exemplo com poucas interações registradas.** Como a base de demonstração foi resetada diversas vezes durante o desenvolvimento, hoje ela não tem visitas, SACs ou planos de ação reais associados aos clientes — os indicadores de "Health Score" e "Sem visita/contato" refletem isso (a maioria dos clientes aparece com os mesmos valores-base, e "Sem visita recente" mostra o total da carteira). Isso é esperado para uma base zerada e não representa um problema do sistema — recomendamos popular alguns registros de exemplo (visitas, SACs, planos) antes de uma demonstração para gestores, para que os indicadores fiquem mais representativos.
- O sistema é 100% local (sem servidor): os dados ficam salvos no navegador de cada computador. Uso em múltiplos computadores ou por múltiplos usuários simultâneos ainda não é suportado nesta versão.
- Os limiares de reconhecimento automático de clientes na importação (introduzidos numa correção recente) foram calibrados com os casos conhecidos até o momento; nomes muito diferentes da grafia oficial (siglas, por exemplo) ainda dependem de cadastro manual de alias em Configurações.
- Esta é uma versão **Preview**: destinada à validação interna e testes reais pela equipe de Customer Success, não para uso em produção definitivo.

## Próximos passos

- Coletar feedback da equipe de Customer Success e dos gestores durante o período de demonstração.
- Continuar a evolução arquitetural planejada (ver `ROADMAP.md`): Services derivados para Health Score, Insights, Dashboard e demais módulos.
- Avaliar a necessidade de popular a base de demonstração com dados de exemplo mais completos (visitas, SACs, planos) para tornar futuras demonstrações mais representativas.
- Priorizar, com base no feedback recebido, os itens já registrados como melhorias futuras no `ROADMAP.md`.

---

*Farol v0.5.0 Preview — primeira versão candidata para demonstração interna do Projeto Farol.*
