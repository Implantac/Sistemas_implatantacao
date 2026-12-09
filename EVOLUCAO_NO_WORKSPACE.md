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

## Rodada atual — consistência na abertura de chamados

- A criação do chamado, a nota inicial de triagem e as notificações geradas nessa operação passaram a usar uma mesma transação PostgreSQL. Conta e vínculo organizacional do solicitante são revalidados sob bloqueio durante a operação.
- Em banco descartável restaurado do backup local, a suíte de autorização real passou **13/13**: incluiu abertura bem-sucedida e falhas forçadas na inserção da interação e da notificação, sem persistência parcial do chamado. O banco de teste foi removido.
- Testes de interface focalizados de disponibilidade e encaminhamento: **5/5**. Typecheck Node e lint dos arquivos alterados passaram.
- Limites: não há chave de idempotência; uma desconexão após o commit pode deixar o resultado incerto e uma repetição criar outro chamado. A concorrência de revogação de atribuição a projeto e de referências relacionadas ainda exige testes específicos. Não se afirma segurança global nem conclusão de toda a jornada.
- A abertura por usuários de suporte continua bloqueada na interface quando os catálogos existentes retornam 403. Um catálogo mínimo dedicado requer desenho de autorização, paginação e testes de isolamento antes de ser liberado; não foi incluído nesta rodada.
- Alteração somente no workspace, ainda não publicada no PR ou implantada. Banco principal preservado.

## Continuidade — testes de revogação e desenho do catálogo

- Em banco PostgreSQL descartável, acrescentados testes para rejeição de cliente e produto de outra organização e para revogação concorrente da conta e do vínculo organizacional durante criação de chamado. Suíte real: **16/16**. O banco descartável foi removido; banco principal não foi usado para escritas de teste.
- Especificação inicial em `DESENHO_CATALOGO_ATENDIMENTO.md`: acesso mínimo, paginação, concorrência, dados necessários e critérios de liberação. Nenhuma nova permissão ou rota foi ativada.
- Corrigido texto da interface: os campos cliente e produto são opcionais; indisponibilidade dos catálogos bloqueia abertura, mas a tela não garantia que o chamado criado tivesse vínculo.
- Não estão comprovadas todas as corridas envolvendo atribuições de projeto, nem existe idempotência para resposta perdida após commit. Atualização permanece no workspace, sem publicação ou deploy.

## Catálogo reduzido para suporte — implementação local

- Nova consulta restrita a usuários ativos com papel `support` e vínculo `suporte`, para a organização da sessão, retornando apenas ID e nome de clientes e produtos. As APIs completas não tiveram permissões ampliadas.
- A fila usa o catálogo reduzido quando os catálogos completos falham, indica que módulos não estão disponíveis e mantém o bloqueio em caso de falha. A API pagina 100 itens; a interface limita o carregamento a 20 páginas por catálogo e bloqueia a abertura acima disso, sem apresentar lista truncada como completa.
- Integração PostgreSQL descartável: **17/17**, incluindo isolamento, paginação, revogação já efetivada, campos mínimos e criação de chamado pelo suporte com referências válidas. Testes UI focados **6/6**; build, typechecks e lint direcionado passaram. Banco de teste removido.
- Limites: sem busca no servidor; paginação não é snapshot. Revogação durante uma consulta já iniciada pode não surtir efeito nessa consulta; concorrência específica não foi testada. Sem teste de jornada completa em navegador nesta rodada. Cliente/produto continuam opcionais e idempotência continua pendente. Necessária revisão antes de produção.
- Trabalho somente no workspace; sem publicação no PR nem deploy.
- Suíte padrão completa após integração: **364 aprovados e 84 ignorados** (testes reais PostgreSQL executados separadamente como acima). Formulário é limpo ao trocar de organização para não reaproveitar seleção anterior.

## Jornada de suporte em navegador isolado

- Chromium acessou uma API e uma interface de teste com banco descartável criado só com esquema e dados fictícios. O perfil suporte carregou nomes pelo catálogo reduzido, escolheu cliente e produto, criou o chamado (HTTP 201) e o reencontrou após recarregar. Consulta ao banco de teste confirmou os dois vínculos e a interação inicial.
- Com respostas 503 simuladas para o catálogo reduzido, a fila permaneceu visível, o aviso apareceu e a abertura ficou bloqueada. Um teste UI adicional confirmou descarte de resposta antiga de catálogo ao trocar de organização; testes focalizados: **7/7**.
- A jornada constatou 403 esperados das APIs completas e de carregamentos globais não permitidos ao suporte. Não foram validados encerramento, notificações externas ou todos os fluxos de atendimento.
- Pendência identificada na revisão: o carregamento de interações e algumas atualizações assíncronas não descartam respostas antigas quando se troca o chamado. Pode mostrar histórico fora de contexto na interface; corrigir e testar antes de afirmar isolamento completo da apresentação.
- Banco e processos de teste removidos, prévia principal verificada HTTP 200. Trabalho apenas no workspace; sem publicação ou implantação.

## AgendaUse — primeira entrega: simulação de replanejamento

- O usuário aprovou desenvolver todos os quatro recursos propostos, em etapas: replanejamento de fases, levantamento de processos, passagem comercial e termo de passagem ao suporte.
- Implementada prévia local no cartão de cada fase do workspace: deslocamento de -365 a 365 dias corridos para tarefas não concluídas com data válida, com datas original e simulada. A prévia usa todas as tarefas carregadas da fase, inclusive as ocultas pelos filtros, e sinaliza concluídas e itens sem data válida.
- A operação é **somente simulação**: não grava, não altera fase, visitas ou treinamentos, não verifica feriados ou conflitos e depende dos dados carregados. O cálculo de dias usa UTC para evitar deslocamento de calendário por fuso. Não há aplicação de datas ou opções de dias úteis nesta rodada.
- Testes direcionados: **6/6** (cálculo incluindo ano bissexto, mudança de ano, datas inválidas, exclusão de concluídas, UI e integração com o workspace); typecheck de frontend, lint direcionado e build passaram. Ainda não houve teste em navegador autenticado ou PostgreSQL para esta função de leitura local.
- Pendentes: operação de replanejamento transacional e auditada; levantamento de processos; passagem comercial; termo para suporte; correção de resposta antiga do histórico de suporte. Apenas no workspace, sem publicação ou deploy.

## Replanejamento — proteção da prévia e desenho da aplicação

- Protegido o carregamento inicial do workspace contra resposta atrasada de projeto ou organização anterior; a tela não mostra o workspace de contexto diferente enquanto carrega. Um teste UI cobre mudança de projeto com resposta antiga tardia.
- A simulação avisa quando a fase está concluída e seus itens estão protegidos; a prévia permanece somente leitura.
- Análise da implementação: os gatilhos de integridade da migração 041 protegem fases concluídas; verificações existentes de permissão de fase ocorrem fora da transação e, sozinhas, não bastam para revogações concorrentes. Documento `DESENHO_REPLANEJAMENTO_SEGURO.md` registra proposta de bloqueios, conflito de versão, histórico e idempotência antes da aplicação em lote.
- Testes direcionados: **7/7**; typecheck frontend, lint e build passaram. A proteção de respostas atrasadas cobre o carregamento inicial, não todas as mutações assíncronas já existentes do workspace. Não houve alteração de banco, teste em navegador autenticado, aplicação efetiva de datas, publicação ou deploy. Os quatro recursos aprovados continuam em andamento.

## Passagem para suporte — resumo interno preliminar

- Adicionado ao workspace do projeto o botão **Visualizar resumo de passagem**. Exibe fases e estado de aceite registrado/verificado, tarefas não concluídas, itens obrigatórios de checklist pendentes e contagens de treinamentos agendados, concluídos e cancelados, usando os dados já carregados no workspace.
- Somente leitura e uso interno: não cria documento, não compartilha com o suporte ou cliente, não registra assinatura ou aceite e não encerra o projeto. Visitas, documentos, chamados e outras obrigações não são avaliados; zero pendências exibidas não comprova prontidão. A visão depende dos dados carregados e pode ficar desatualizada.
- Testes UI direcionados, incluindo integração no workspace e distinção de aceite não verificado: **10/10**. Typecheck frontend, lint direcionado e build passaram. Não testado em navegador autenticado; nenhuma nova rota ou migração.
- Ainda faltam termo formal persistido/versionado, regras e autorização de compartilhamento, confirmação pelo suporte/cliente, levantamento de processos, passagem comercial e aplicação transacional do replanejamento. Permanece pendente a revisão das respostas tardias das mutações e do histórico de suporte. Não houve publicação ou deploy.

## Validação em navegador e fins de semana na simulação

- Em Chromium, contas fictícias de gestor e consultor atribuído abriram o resumo interno e simularam datas em projeto de banco isolado. A prévia exibiu as pendências esperadas; foram conferidos +7 dias, -2 dias e ajuste opcional de domingo para segunda. Nenhuma requisição de escrita foi emitida durante as interações e a data da tarefa permaneceu inalterada no banco de teste.
- Acrescentada opção, desligada por padrão, de mover datas simuladas de sábado ou domingo para segunda-feira. É ajuste individual e pode alterar a distância entre tarefas; feriados não são considerados. Nenhuma data é gravada.
- Na primeira tentativa o menu lateral interceptou o clique direto no checkbox. O controle foi reposicionado no cartão e o clique direto funcionou nos testes de gestor e consultor em viewport desktop; isso não comprova correção geral de layout ou mobile.
- Testes focados: **10/10**, typecheck frontend, build e lint direcionado passaram. O ambiente de teste, processos e banco descartável foram removidos; prévia principal HTTP 200.
- O desenho da passagem formal foi registrado em `DESENHO_PASSAGEM_SUPORTE.md`. Termo persistido, compartilhamento e confirmações continuam não implementados. Levantamento, passagem comercial, aplicação transacional do replanejamento e pendências de respostas antigas continuam abertos. Nenhuma publicação ou deploy.

## Histórico da fila de suporte — respostas atrasadas

- A interface identifica o histórico pelo par organização/chamado e pela geração da requisição. Respostas antigas são descartadas quando a seleção muda, inclusive ao retornar ao chamado anterior; atualização após interação busca novamente o histórico do chamado ainda selecionado.
- O rascunho de interação é limpo ao trocar de chamado/organização. Histórico indisponível agora mostra erro e ação para tentar novamente, em vez de afirmar que não há interações.
- Testes UI focalizados **10/10**, cobrindo troca A→B→A com resposta tardia, gravação concluída após trocar de chamado, erro e repetição, além de disponibilidade e encaminhamento. Typecheck frontend e lint focalizado passaram; build passou antes do último pequeno ajuste de atualização do histórico. Não houve teste em navegador autenticado nem alterações em banco ou APIs nesta rodada.
- Isto não resolve todas as respostas tardias de mutações ou notificações da fila nem idempotência da criação. Os quatro recursos aprovados inspirados no AgendaUse continuam em desenvolvimento: aplicação de replanejamento, levantamento, passagem comercial e termo formal não foram concluídos. Trabalho apenas no workspace; sem publicação ou deploy.
- Build repetido após o ajuste final: passou. Nesta sessão a prévia principal não responde e o binário PostgreSQL 17 local não está instalado; o cluster de dados permanece no workspace e não foi modificado. Não foi possível reativar ou verificar a aplicação completa nesta rodada.

## Levantamento de processos — roteiro temporário

- Adicionado roteiro interno ao workspace de projeto com perguntas comerciais e financeiras e módulos opcionais de estoque, fiscal, produção e integrações, selecionados explicitamente. As respostas ficam apenas no estado da tela; o aviso informa que não são salvas nem enviadas, são perdidas ao sair/recarregar/trocar de projeto e não devem conter segredos ou dados sensíveis. Não confirma escopo, aceite ou atividades.
- Testes UI direcionados do roteiro e prévias: **12/12**; typecheck frontend, build e lint direcionado passaram. Corrigidas chaves React duplicadas identificadas durante os testes e executados os testes novamente. Ainda sem teste em navegador autenticado nesta rodada.
- A prévia principal foi restaurada: PostgreSQL 17.12 instalado e cluster existente reiniciado sem recriação; API e interface ativas, interface HTTP 200 e autenticação sem sessão HTTP 401. A prévia usa dados locais e não é produção.
- Pendente: persistência segura, controle de acesso e concorrência, modelos versionados e jornada completa de levantamento; passagem comercial, termo formal e aplicação transacional do replanejamento. Nada publicado nem implantado.

## Levantamento — arquivo local de rascunho

- Adicionadas ações explícitas para baixar e carregar rascunho JSON no dispositivo; não há persistência no servidor, compartilhamento ou envio automático. A interface informa que o arquivo não é criptografado, inclui respostas de módulos desmarcados e não comprova autoria/integridade. Não incluir informações sensíveis.
- A importação exige confirmação antes de substituir o rascunho; confere organização, projeto, versão, módulos, perguntas e limites, e rejeita arquivo inválido sem substituir o conteúdo. A comparação de IDs é proteção contra engano, não garantia criptográfica nem autorização. O arquivo pode ser editado externamente.
- Testes UI e lógica: 14/14 no conjunto focalizado, incluindo importação, cancelamento e arquivo de outro projeto. Typecheck frontend, lint e build passaram; após pequeno ajuste de tratamento de erro/aviso, teste do roteiro 4/4 e lint passaram novamente. Não testado em navegador autenticado ou download real. A prévia principal respondeu HTTP 200.
- Persistência versionada e colaborativa no servidor segue pendente, assim como passagem comercial, termo formal e aplicação transacional do replanejamento. Não houve publicação ou deploy.

## Levantamento — prevenção de perda e consistência do arquivo

- Quando o roteiro contém respostas ou módulos selecionados, a página solicita ao navegador um aviso antes de fechar ou recarregar. O comportamento depende do navegador; navegação dentro do ERP e troca de projeto não são bloqueadas. Baixar o arquivo não desativa o aviso, pois o aplicativo não pode verificar se foi salvo.
- Corrigido um limite inconsistente: agora o sistema recusa gerar JSON acima de 30.000 bytes, pois a importação rejeita arquivos desse tamanho. O erro pede redução das respostas, sem afirmar que houve download.
- Testes focalizados: **16/16**, incluindo acionamento/remoção do aviso, importação e rejeição de arquivo grande; build, typecheck frontend e lint direcionado passaram. Testes usam ambiente simulado; o download real e o alerta em navegador autenticado não foram verificados nesta rodada. Arquivos continuam sem criptografia e o roteiro não é salvo no servidor.
- Persistência segura, passagem comercial, termo formal e aplicação de replanejamento continuam pendentes; sem publicação ou deploy.

## Levantamento — base de persistência em desenvolvimento

- Criada migração local `053_project_process_surveys.sql` e endpoints internos GET/PUT de rascunho por projeto. Inicialmente restritos a admin SaaS ou gestor ativo com vínculo de gestão, na organização da sessão; cliente e consultor não recebem acesso. Escrita valida campos, limita respostas, revalida conta e vínculo sob bloqueio, serializa pelo projeto e usa revisão otimista. Salvar e registrar evento no histórico são uma transação.
- Banco PostgreSQL descartável restaurado do backup: **6/6 testes** para gravação/leitura, conflito de revisão, restrição de tenant e perfis, dado inválido, falha de histórico com rollback, concorrência de gravações, revogação concorrente do vínculo e integridade de referência. Banco descartável removido; typecheck Node e lint direcionado passaram.
- **A migração não foi aplicada ao banco principal e a tela ainda não está conectada aos novos endpoints.** O roteiro atual continua temporário/arquivo local. Na ausência da tabela, os endpoints respondem indisponibilidade; esta base não constitui funcionalidade persistente pronta para uso.
- Limites: a tabela mantém apenas a versão atual e um número de revisão, não histórico de conteúdo; a exclusão de projeto com rascunho é restringida pela FK. Idempotência para resposta perdida, migração de dados/exportações, integração da interface, acessibilidade, revogação da conta concorrente e ensaio de navegador ainda precisam de trabalho. Não se garante segurança de todo o ERP.
- Sem migração no banco principal, publicação ou deploy. Passagem comercial, termo formal e replanejamento mutável seguem pendentes.

## Verificação para atualização no GitHub

- Em preparação para o PR, build, typechecks de frontend/backend e lint direcionado passaram. Na execução inicial paralela de testes houve um timeout em um teste de encaminhamento sob carga; repetida a execução sem build/typecheck concorrentes, testes focados passaram **26/26**. O timeout deve ser acompanhado; não prova falha funcional ou elimina risco de intermitência.
- A migração 053 e a API de rascunho são trabalho em andamento: o banco principal não foi migrado e a tela não usa a persistência. A publicação no PR é para revisão, não é autorização de migração, merge ou deploy.
