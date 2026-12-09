# Revisão de segurança e continuidade — rodada atual

## Estado da revisão

**Em andamento; não é uma revisão ponta a ponta concluída nem uma homologação de produção.** Esta rodada priorizou autenticação, autorização da gestão legada de usuários e privacidade básica de logs. O relatório anterior `RELATORIO_REVISAO_IMPLANTACAO_PONTA_A_PONTA.md` e o plano de evolução continuam relevantes para a jornada funcional e pendências anteriores.

As correções desta rodada existem apenas no workspace. Não foram publicadas no PR, aplicadas ao repositório remoto, mescladas nem implantadas. Qualquer ambiente implantado com o código anterior pode continuar vulnerável; não presumir que a correção local protege um sistema publicado.

## Achados e correções

### P0 — Cadastro público permitia selecionar papel e organização

- **Evidência:** a rota pública `POST /api/v1/auth/register` encaminhava ao serviço os campos de papel e o identificador de organização fornecidos pelo solicitante. Em reprodução HTTP com serviço simulado, uma requisição sem autenticação solicitando `admin_saas` recebeu 201 e chegou ao serviço de cadastro. O teste não criou usuário real no banco.
- **Contenção local:** a rota retorna 503 `REGISTRATION_UNAVAILABLE`, sem chamar o serviço de registro, independentemente do papel solicitado. O cadastro público fica indisponível até ser implementado um fluxo autorizado de convites, atribuição de papéis e vínculo com tenant.
- **Limites:** isto protege essa rota no código local, não outros pontos de criação de usuários nem quaisquer ambientes que ainda usem a versão anterior. O método legado `AuthService.register` continua no código e deve ser revisado antes de qualquer nova exposição. É necessário investigar o histórico de contas e acessos em ambientes existentes, preservando evidências.

### P0 — Gestor podia atribuir privilégios pela gestão legada

- **Evidência:** as rotas legadas de criação e edição de usuários aceitavam `project_manager`, inclusive com papel `admin_saas` e permissões arbitrárias; a exclusão também era permitida. Testes HTTP com serviços simulados retornaram 201/200/200 antes da contenção.
- **Contenção local:** criar, editar e excluir usuários em `/api/v1/users` foi restrito a `admin_saas`. Testes HTTP confirmam 403 para as três mutações feitas por gerente e a continuidade da rota de criação para administrador em cenário simulado.
- **Limites:** gerentes perdem temporariamente a gestão legada de usuários. A checagem existente usa o papel do JWT; a revogação imediata e a verificação do estado atual do administrador não foram implementadas nesta rodada. Outras rotas de membros e provisionamento ainda precisam de auditoria, assim como a atomicidade entre mutação e auditoria.

### P1 — Valores de query podiam aparecer em logs de requisição

- **Evidência:** os logs incluíam a URL completa e o manipulador global de erros registrava query e parâmetros, que podem conter informações sensíveis.
- **Contenção local:** logs gerais de requisição não incluem query string nem fragmento; o contexto do tratamento global de erros não inclui query nem parâmetros capturados e registra URL sem query.
- **Limites:** dados sensíveis ainda podem aparecer em segmentos do caminho, mensagens/objetos de erro, outras instruções de log, proxies, serviços externos ou logs já produzidos. Não é uma política abrangente de redação ou retenção. A preservação, acesso e tratamento de logs existentes precisam de revisão.

## Validação executada

- Reprodução dos dois comportamentos inseguros com testes HTTP e serviços simulados, antes das respectivas contenções.
- Testes específicos de cadastro, gestão de usuários e logs; suíte padrão final: **293 aprovados e 67 ignorados**.
- Build, ambos os typechecks e lint direcionado passaram após o último ajuste defensivo no manipulador de erros; os testes direcionados e a suíte completa também passaram.
- Nenhuma integração contra PostgreSQL real foi executada nesta rodada. Não houve mutação deliberada do banco local.

## Próximas etapas prioritárias

1. Revisar e publicar as contenções em branch de revisão, com aprovação, antes de considerar qualquer implantação. Se houver ambiente ativo acessível, tratar os dois achados de autorização como incidente potencial, restringir acesso e revisar usuários e logs de forma segura.
2. Auditar todas as demais rotas de criação, convite, alteração de papéis, permissões e vínculos; implementar política explícita, verificações de ator ativo no servidor e operações transacionais auditadas.
3. Revisar autenticação completa: sessão, revogação persistente e distribuída, restauração em falhas de rede e troca segura de tenant. A blocklist atual é apenas em memória e não oferece revogação compartilhada entre processos ou após reinício.
4. Reexecutar integrações HTTP/PostgreSQL em banco descartável e testes reais de navegador, com perfis e tenants distintos; revisar as áreas de acesso por projeto, documentos, notificações, agenda e horas.
5. Completar a jornada funcional até aceite e encerramento e validar relatórios, exportações, backup e restauração de banco **e** documentos. Não há prova de cobertura integral nem de prontidão para produção.

## Continuação — validação do administrador e logs de repositório

Após a contenção de permissões legadas, as três mutações de usuários passaram a consultar o estado atual do ator: usuário ativo com papel `admin_saas` e organização do token existente. Um JWT com papel antigo não basta quando o cadastro já foi desativado ou rebaixado antes da consulta. A checagem é um pré-requisito separado da gravação, não uma proteção transacional contra revogação simultânea; preserva o tratamento atual de administrador global e não cobre outras rotas.

O repositório base deixou de acrescentar SQL e parâmetros ao contexto de log de erros. O conteúdo do próprio erro do banco e outros registradores ainda requerem revisão e podem expor informações.

Validação da continuação: 299 testes aprovados e 67 ignorados; build, dois typechecks e lint direcionado aprovados. Os testes de autorização usaram banco simulado; a integração com PostgreSQL real não foi executada nesta rodada. As alterações seguem somente no workspace.

## Continuação — membros e convites de organização

Foi reproduzido com HTTP e banco simulado que um gestor podia atribuir diretamente o papel de administrador do tenant, inclusive ao atualizar um vínculo. O código da listagem de convites incluía o token dos convites e não restringia explicitamente a consulta à gestão. Como contenção, as rotas de mutação de memberships e consulta/criação de convites retornam 503, inclusive para administradores. A listagem de membros agora exige o mesmo tenant do JWT e consulta o estado atual do ator e seu papel de gestão. A interface foi reduzida a uma consulta com aviso explícito e tratamento de falhas.

A contenção reduz funcionalidade, não constitui implementação segura de delegação ou convite. Outras rotas e tokens já expostos continuam pendentes de revisão. Os testes HTTP usaram banco simulado: não se comprovou comportamento contra PostgreSQL real ou revogação concorrente. Resultado da suíte padrão: 310 aprovados e 67 ignorados; build, typechecks e lint direcionado passaram. O cluster local exige PostgreSQL 17.12 e não foi iniciado com a versão 17.11 disponível. Nenhuma alteração foi publicada ou implantada.

## Continuação — concorrência de sessão

A restauração, login e logout local agora descartam respostas antigas que poderiam reativar ou sobrescrever uma sessão mais recente; o transporte de login deixou de persistir credenciais por conta própria. `/auth/me` recusa conta inativa ou cujo papel atual não corresponde ao do token. Testes de corrida e testes HTTP com banco simulado passaram; a suíte padrão totalizou 319 aprovados e 67 ignorados, com build, typechecks e lint direcionado aprovados.

A checagem de estado atual não foi aplicada a todas as APIs. A blocklist de logout continua em memória; tokens emitidos em tentativa de login descartada não são revogados automaticamente. Falha de rede durante restauração ainda encerra a sessão local. Falta teste contra PostgreSQL real e em múltiplas abas. Alterações permanecem locais.

## Continuação — falha temporária na restauração

Uma falha temporária ou uma resposta inválida em `/auth/me` não apaga mais o token automaticamente: a identidade em cache é descartada, o aplicativo permanece bloqueado e oferece nova tentativa ou saída. Uma recusa HTTP 401 limpa a sessão. O App não consulta acesso do tenant antes de confirmar o usuário. Isso não valida a segurança do armazenamento local, a revogação distribuída, o comportamento entre abas ou a disponibilidade do servidor. Suíte 334 aprovados/67 ignorados; build, typechecks e lint direcionado passaram. Testes de rede simulados, sem PostgreSQL ou navegador real nesta rodada; alterações somente no workspace.

## Continuação — coordenação de sessão entre abas

A mudança ou remoção de token em outra aba passa a suspender a identidade anterior e solicitar nova verificação. Respostas antigas de login/verificação não sobrescrevem a credencial atual, e 401 atrasado dos dois clientes de API revisados não encerra uma sessão nova. Testes de eventos simulados e de corridas passaram; suíte padrão: 344 aprovados e 67 ignorados, com build, typechecks e lint direcionado aprovados. Ainda são necessários testes com abas reais e auditoria dos outros clientes; requisições já enviadas não são canceladas e a revogação continua não distribuída. Alterações somente no workspace.

## Continuação — atomicidade e concorrência da gestão legada de usuários

Foi reproduzida em PostgreSQL descartável uma falha de integridade: a edição de um usuário persistia mesmo quando a gravação da auditoria falhava e a API devolvia erro. Criação, edição e exclusão agora compartilham uma transação com a auditoria. O estado do administrador é revalidado sob bloqueio de linha até o encerramento da transação. Testes reais confirmaram rollback para falhas de auditoria nas três operações e verificaram as duas ordens de concorrência com desativação do administrador.

Validação: 10 testes de autorização/atomicidade e 64 de integridade de fases passaram no PostgreSQL 17.12 descartável, restaurado do backup e removido ao final; o banco principal foi preservado. Suíte padrão: 346 aprovados e 77 ignorados, incluindo os testes reais que exigem URL de teste. Build, typechecks e lint direcionado passaram. A correção cobre apenas o fluxo legado de usuários e não resolve revogação distribuída, demais rotas ou resultados incertos após perda de resposta. Está local; uma tentativa com a credencial GitHub anterior recebeu 401 e não houve publicação.
