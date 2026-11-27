# Evolução do projeto no workspace

Este arquivo é um resumo de acompanhamento e deve ser atualizado ao fim de cada rodada; ele não é uma telemetria automática. A prévia **Prévia do ERP** executa o código local e aplica atualizações da interface pelo Vite enquanto os serviços estiverem ativos.

## Estado atual

- **Prévia:** frontend, API e PostgreSQL local iniciados. A página respondeu HTTP 200; a API sem sessão respondeu 401; o cadastro público contido respondeu 503.
- **Banco:** cluster local existente, inicializado com PostgreSQL 17.12. A prévia utiliza o banco local do projeto: **ações realizadas na interface podem gravar ou excluir dados nele**. Não usar a prévia como produção nem compartilhar dados sensíveis.
- **Última validação:** suíte padrão 363 aprovados e 79 ignorados; 12 testes de autorização/portal em PostgreSQL descartável separadamente; Chromium com conta fictícia para consulta do portal; build, typechecks e lint direcionado aprovados. Não é homologação integral.
- **GitHub:** alterações em revisão no PR #1, branch `atualizacao/evolucao-seguranca-local`; consulte o histórico do PR para o commit mais recente. Não houve merge nem deploy.

## Evolução realizada

1. **Implantação e dados:** avanços em projetos, fases, checklist, treinamentos, documentos e vínculos, com testes de integridade e contenções onde as regras ainda não foram comprovadas.
2. **Acesso e segurança:** revisão de escopo por tenant e atribuição em partes do sistema; contenções no cadastro público, permissões de usuários, membros e convites. Cobertura ainda não é global.
3. **Confiabilidade:** retry de leituras com restrição de gravações, indicação de falhas em dados compartilhados, proteção de CSV e bloqueio de formatos de exportação incompletos.
4. **Sessão:** verificação de usuário ativo na restauração, tratamento de falha temporária, proteção de corridas e coordenação básica de mudanças de token entre abas. Revogação distribuída ainda pendente.
5. **Interface:** substituição de indicadores demonstrativos, notificações reais recentes, busca parcial identificada e menu de usuário com ações funcionais ou explicitamente indisponíveis.
6. **Cabeçalho:** ações sem efeito foram removidas; configurações e empresas navegam quando permitido. Perfil e troca de organização permanecem indisponíveis.
7. **Integridade de usuários:** criação, edição e exclusão legadas são transacionais com a auditoria; foi validado que falhas de auditoria revertem dados e que o estado atual do administrador é bloqueado durante a operação. Testes realizados em banco descartável, não no principal.

8. **Notificações — leitura em lote:** adicionada a ação de marcar todas como lidas, com confirmação explícita de que inclui notificações fora das últimas 50, proteção contra cliques repetidos, recarga após confirmação do servidor e aviso de resultado incerto em caso de erro. Testes de interface simulados cobrem falha e troca de organização; a alteração usa endpoint preexistente e não foi exercitada em navegador autenticado ou banco real nesta rodada.

9. **Páginas de notificações:** carregamento de registros anteriores em lotes de até 50 e atualização manual, com ordenação por data e ID, inclusive data nula. O endpoint confere destinatário, organização e identidade ativa; cursor inválido ou excluído exige correção/atualização. Testes em banco descartável cobriram 106 registros, empates, nova notificação entre páginas, isolamento e usuário inativo. A interface foi testada com mocks, não em navegador autenticado. Não é um retrato congelado: exclusões ou alterações simultâneas de data podem mudar o resultado; novas notificações exigem atualização. Falta validar desempenho e indexação com volume de produção.

10. **Jornada por perfil:** ensaio exploratório em Chromium com administrador, gestor, consultor, suporte, desenvolvedor e cliente, em banco e armazenamento descartáveis com dados fictícios, ambos removidos. Foram validados alguns fluxos de tarefas, fases, checklist, treinamento, upload, chamado e notificações. Problemas prioritários observados: edição de tarefa do consultor retorna 400, portal do cliente tem listagens 404, e suporte pode apresentar fila vazia após falhas 403. Também há fase indisponível na documentação e preferências do workspace que não persistem. Detalhes, reproduções e limites em `RELATORIO_JORNADA_USUARIO_MULTIPERFIL.md`. Não houve correções de código nesta rodada nem homologação de todas as jornadas.

11. **Correções do ensaio:** conversão de horas corrigiu edição de tarefa; fila de suporte passou a carregar independentemente dos catálogos e a indicar falhas; documentos consultam fases do projeto; filtros temporários deixaram de fingir persistência. Tarefa, visualização da fila, vínculo de documento e novo chamado retestados em Chromium e PostgreSQL descartável. Suporte ainda não consegue abrir chamados quando catálogos são negados, e a persistência dos filtros continua indisponível. Naquela rodada, o portal do cliente ainda apresentava listagens 404; a consulta limitada foi adicionada na rodada seguinte. Detalhes e limites no relatório multiperfil.

12. **Rodada atual — portal do cliente:** visão de leitura limitada para projetos e chamados autorizados, com filtro de concessões e revalidação atual no SQL; sem detalhes, documentos ou aceite. A lista exibe no máximo 100 itens por tipo e avisa quando truncada. Testes em banco descartável cobriram isolamento, escopo e revogações; consulta real em Chromium com conta fictícia funcionou. A tela interna ainda usa o fluxo anterior, e as demais rotas e operações do portal não foram homologadas. Detalhes em `RELATORIO_JORNADA_USUARIO_MULTIPERFIL.md`.

## Pendências importantes

- Corrigir e retestar os achados P0/P1 ainda abertos, especialmente detalhes e operações seguros do portal, listagens internas e catálogos para suporte, em `RELATORIO_JORNADA_USUARIO_MULTIPERFIL.md`.
- Revisar as alterações no PR e validar segurança antes de qualquer implantação.
- Revisar todas as rotas e perfis para autorização por tenant, usuário ativo e atribuição; validar revogação concorrente e persistente.
- Implementar gestão segura e auditada de usuários, membros, convites e troca de organização; atualmente há bloqueios provisórios.
- Concluir agenda e horas, validação de relatórios e métricas, contagem global e atualização em tempo real das notificações, testes de desempenho da paginação, e exportações reais nos formatos indisponíveis.
- Testar em navegador real e banco descartável o fluxo completo até aceite/encerramento; validar backup e restauração de banco **e documentos**.

Detalhes e evidências: `PLANO_EVOLUCAO_SOFTWARE_HOUSE.md`, `RELATORIO_REVISAO_IMPLANTACAO_PONTA_A_PONTA.md` e `RELATORIO_REVISAO_SEGURANCA_E_CONTINUIDADE.md`.
