# Ensaio de operação — jornada multiperfil

## Objetivo e limites

Teste exploratório por navegador Chromium automatizado, conduzido como se pessoas de diferentes funções usassem o ERP. Não substitui entrevistas com usuários reais, homologação integral, teste de segurança global, teste de carga ou avaliação completa de acessibilidade. Foram percorridas telas e algumas operações, mas não todas as combinações de funções, dados e estados do sistema.

Ambiente isolado: PostgreSQL local descartável com **apenas a estrutura** restaurada do backup e dados fictícios criados para o ensaio; API e interface separadas da prévia principal. Preparei por SQL uma organização, empresa, cliente, projeto, seis contas, vínculos e notificações — isso não comprova que o cadastro pela interface cria todos esses vínculos. O navegador bloqueou conexões externas e SMTP foi desabilitado para a API do ensaio. O banco e o armazenamento descartáveis foram removidos após a verificação. Não foram realizados envios externos deliberados, deploy ou alterações no banco principal pela jornada.

Perfis acessados por login real: administrador SaaS, gestor de projetos, consultor, suporte, desenvolvedor e cliente. Usei tela desktop 1440×900; uma verificação superficial também foi feita em 390×844. As verificações em banco confirmaram os registros mencionados abaixo antes da remoção do banco descartável.

## O que consegui fazer

- **Gestor:** consultar a Central de Implantação, clientes, projetos, tarefas, documentação, suporte e demais menus disponíveis. Abrir o workspace de um projeto fictício e criar uma fase, um checklist e um treinamento. Os três registros foram confirmados no banco de teste.
- **Gestor → consultor:** criar pela interface uma tarefa atribuída ao consultor. A tarefa permaneceu visível após recarregar e apareceu no login do consultor. A tentativa de alterar seu status pelo consultor falhou, conforme achado P0 abaixo.
- **Documentos:** enviar um TXT fictício ligado ao projeto. A API retornou 201 e o documento apareceu na biblioteca; não consegui associá-lo à fase porque o seletor não a ofereceu. Não testei download, aprovação ou restauração do arquivo.
- **Suporte pelo gestor:** abrir um chamado fictício vinculado ao cliente. A API retornou 201; depois de recarregar, a fila do gestor mostrou cliente e responsável. Não completei atendimento, encaminhamento ou encerramento.
- **Notificações:** o gestor carregou as 55 notificações iniciais em duas páginas, marcou uma individualmente e confirmou a leitura das demais. A API retornou sucesso e, na inspeção posterior, as 55 originais estavam lidas. Outras notificações foram geradas durante a jornada e não fazem parte dessa contagem. Não validei atualização em tempo real ou concorrência no navegador.
- **Administrador, desenvolvimento e cliente:** acessei as respectivas áreas e verifiquei conteúdo e erros; isso não demonstra suas jornadas completas. No celular, conferi apenas entrada e tela inicial: não houve rolagem horizontal global nessa tela, mas não houve teste funcional mobile completo.

## Achados priorizados

### P0 — impede o trabalho ou pode levar a conclusões incorretas

1. **Consultor não conseguiu atualizar a tarefa que lhe foi atribuída.** Caminho: entrar como consultor → Tarefas → Editar → mudar status para Em Andamento → Atualizar Tarefa. A API retornou HTTP 400, indicando `estimatedHours` e `actualHours` como texto quando esperava números. O formulário permaneceu aberto e o banco continuou com status pendente. Reproduzido com os campos de horas originalmente em zero. Impacto: a pessoa recebe trabalho, mas não consegue avançá-lo pelo fluxo testado. Investigar serialização dos campos e apresentar erro acionável; testar criação, edição, campos vazios e valores numéricos.

2. **Portal do cliente não carregou os projetos nem chamados.** Após o login da conta cliente fictícia, com perfil de portal preparado no banco, as requisições de listagem retornaram 404 `ROUTE_NOT_FOUND` para `/platform/organizations/:id/portal/projects` e `/portal/tickets`. A tela mostrou falhas e nenhuma opção de projeto. Há rotas de detalhe por ID, mas a listagem esperada pela interface não foi encontrada neste ensaio. Impacto: o cliente não consegue iniciar a jornada de acompanhamento e aceite por essa tela. É preciso implementar/reconciliar as listagens com escopo de portal, sem abrir dados de outros clientes, e testar seleção, documentos, comentários e aceite.

3. **Fila de suporte apresenta vazio e zeros após falha de dados necessários.** Como suporte, o carregamento de clientes e produtos retornou 403; a tela exibiu mensagens de falha, opções vazias e “Nenhum chamado encontrado”. Um chamado já existia e aparecia para o gestor; no mesmo momento, o painel de escalonamento do suporte mostrou 1 chamado aberto enquanto o resumo da fila mostrava 0. A discrepância é confirmada, mas não prova que o suporte tenha autorização para esse chamado específico. Impacto: uma falha de carregamento pode ser interpretada como fila vazia. Alinhar o acesso mínimo por papel com a política de atribuição e separar dados indisponíveis de zero/nenhum, sem ampliar acesso indevidamente.

### P1 — interrompe ou dificulta a jornada

4. **Documentação não ofereceu a fase existente.** Depois de criar uma fase no workspace, abri Documentação, selecionei cliente e projeto; a lista de fase permaneceu apenas em “Selecione uma fase”, inclusive após novo login/recarregamento. O upload de teste foi salvo com `projectPhaseId` nulo. A tela usa as fases presentes no projeto carregado pelo contexto; deve buscar dados atualizados e autorizados para permitir o vínculo correto. O envio para o projeto funcionou, mas não comprova a jornada documental completa.

5. **Agenda, horas e visitas não atendem o consultor.** Os menus estão visíveis, mas o consultor recebeu 403 ao consultar agenda e horas; a tela de visitas informa restrição. As ações de criação e aprovação também estão contidas. É uma restrição conhecida de segurança, não uma autorização para liberar rotas: definir escopo por projeto/atribuição e recuperar as funções legítimas com testes.

6. **Preferências do workspace aparentam salvar, mas não persistem.** No projeto, preenchi a busca de tarefas; houve PUT HTTP 200 de preferências, porém ao recarregar e reabrir o projeto o filtro voltou vazio. O endpoint atual devolve o conteúdo sem demonstrar gravação. Evitar confirmação implícita de persistência ou implementar armazenamento por usuário e projeto com isolamento e testes.

7. **Nome e responsável do chamado ficaram temporariamente incorretos após criação.** Logo depois do POST bem-sucedido, a fila do gestor mostrou “Cliente não informado” e “Sem responsável”, embora a resposta e o banco contivessem os vínculos. Após recarregar a fila, os nomes apareceram corretamente. Atualizar a representação com dados enriquecidos antes de apresentar o resultado, ou recarregar a lista com indicação clara.

8. **Primeira fase aparece como “Fase 0”.** A fase criada foi persistida com ordem 0 e exibida como Fase 0. É uma dificuldade de compreensão, não foi demonstrada falha de ordenação. Decidir a convenção e apresentar numeração humana consistente sem alterar regras de sequência indevidamente.

9. **Cadastro do projeto revela complexidade operacional.** O formulário requer Empresa Legada e oferece Cliente SaaS separadamente. A seleção de equipe informa que ainda não é salva. O cenário desta rodada foi vinculado previamente por SQL, portanto não valida a criação natural do cliente até o projeto. O fluxo precisa deixar clara a relação e permitir composição segura da equipe.

10. **Menus e permissões nem sempre refletem a ação real.** O desenvolvedor viu “Homologação”, mas essa opção abriu a listagem geral de projetos e gerou 403 ao buscar templates; “Indicadores Dev” abriu um aviso de restrição para relatórios financeiros. A pessoa de desenvolvimento foi identificada genericamente como “Usuário” no cabeçalho lateral. Revisar nomes, destino e disponibilidade por papel, sem conceder privilégios além do necessário.

### P2 — orientação e confiança

11. **Alertas globais de coleções sem relação direta com a função.** Suporte e cliente recebem alertas sobre projetos, tarefas, treinamentos e visitas internas, por chamadas 403 no carregamento global; consultor e desenvolvedor recebem alerta de visitas. Embora o aviso evite tratar falha como dado ausente, adiciona ruído permanente. Carregar apenas coleções permitidas/necessárias e distinguir “não se aplica” de falha operacional.
12. **Dashboard principal indisponível por contenção.** Para gestor, a tela explica que indicadores demonstrativos foram retirados; a Central de Implantação apresenta indicadores com ressalvas. A contenção evita números inventados, mas obriga o usuário a descobrir outra página.
13. **Configurações globais merecem revisão.** A interface apresenta “Configurações do Sistema” e “Salvar Alterações”, enquanto o código consultado persiste essas configurações em `localStorage` do navegador. Não foi verificado efeito de cada opção no restante do produto; não presumir que a configuração seja compartilhada ou efetiva no servidor.
14. **Formulários e densidade.** Foram observados vários controles sem identificação acessível ligada ao rótulo e telas muito extensas, especialmente suporte e financeiro. É necessária avaliação de teclado, leitor de tela e fluxos em mobile; uma leitura automatizada de elementos não substitui testes assistivos.

## Prioridade sugerida de correção

1. Corrigir edição de tarefa e testar gestor/consultor com persistência e autorização.
2. Recuperar listagens do portal com isolamento e testar cliente até aceite, incluindo ausência de acesso cruzado.
3. Corrigir estados de carregamento e dependências autorizadas do suporte; verificar fila, atendimento e encaminhamento até desenvolvimento.
4. Corrigir seleção de fase em documentos e testar upload/download/aceite com armazenamento isolado.
5. Implementar agenda/horas/visitas por atribuição; resolver preferências, menus, atualização de chamado e numeração.
6. Completar jornadas de financeiro, treinamentos, relatórios, notificações, exportações, acessibilidade e uso mobile com critérios de aceite específicos.

## Ainda não comprovado

Não foram concluídos o aceite/encerramento de implantação, ciclo completo de chamado e desenvolvimento, QA/release, faturamento e baixa, envio de mensagens/e-mail, integração externa, backup e restauração de documentos, testes de todos os perfis/permissões ou uso em produção. O ensaio não corrigiu os achados. A prévia principal usa o banco local do projeto e pode alterar seus dados; não usá-la como produção.

## Correções aplicadas após o ensaio

- **Tarefa do consultor:** o cliente converte decimais válidos recebidos do PostgreSQL para números e rejeita horas malformadas, evitando reenviá-las como texto ou substituí-las silenciosamente por zero. Reensaio no Chromium: gestor criou tarefa atribuída ao consultor; consultor mudou para Em Andamento; PUT retornou 200 e banco descartável confirmou `in_progress`.
- **Fila de suporte:** a fila, catálogos e base de conhecimento carregam independentemente. Erro da fila exibe indisponibilidade no lugar de zero/vazio; falha de clientes/produtos não esconde uma fila autorizada e bloqueia a abertura para não criar vínculo incompleto. Contagens indicam que dependem dos filtros. Em navegador, o suporte passou a visualizar o chamado autorizado apesar dos 403 dos catálogos; abertura permanece bloqueada enquanto os catálogos não forem disponibilizados com segurança. Após criação pelo gestor, a lista é recarregada para exibir nomes corretos. **Contenção parcial, não solução definitiva de permissões e operação de suporte.**
- **Documento por fase:** ao escolher o projeto, a interface consulta o workspace autorizado, limpa a fase anterior, trata erro e descarta respostas atrasadas. Em navegador, uma fase criada no projeto ficou disponível e um TXT fictício foi enviado com o identificador da fase confirmado no banco descartável. Download, aceite e restauração não foram revalidados nesta rodada.
- **Preferências do workspace:** filtros agora são explicitamente temporários; a interface não chama mais o endpoint que fingia salvar e os endpoints GET/PUT respondem 503. É contenção transparente, não persistência implementada. No navegador, o filtro deixou de aparecer após recarregar, como indicado.
- **Validação:** suíte padrão 359 aprovados e 78 ignorados; build, typechecks de frontend/backend e lint direcionado aprovados. Novos testes de interface cobrem disponibilidade da fila, horas, consulta de fases, erros e resposta atrasada. Chromium com API e PostgreSQL separados e dados fictícios; banco e arquivos descartáveis removidos após o ensaio.

**Ainda prioritário:** portal do cliente continua sem listagens funcionais (404); não foi reaberto sem validar regras de acesso por cliente e projeto. Suporte ainda precisa de catálogos autorizados, agenda/horas/visitas seguem contidas, e permanecem os demais achados do relatório. Nenhum deploy ou publicação nesta rodada.

## Evolução posterior — consulta limitada do portal

A conta de cliente agora tem uma visão **somente leitura** de projetos e chamados autorizados, com status e progresso informado. Não abre o detalhe antigo nem habilita documentos, comentários ou aceite: essas funções ainda precisam de revisão. A interface indica esse limite e sinaliza quando há mais de 100 registros em cada lista; não há paginação nesta versão. Perfis internos continuam no fluxo anterior, cujas listagens ainda não foram corrigidas.

O novo endpoint exige organização do token, usuário `client_director` ativo, membership atual `cliente` e concessão ativa, e aplica os escopos de cliente ou projetos atribuídos no próprio SQL. A ligação de projeto ao cliente usa a ponte legada e não presume vínculo ambíguo; chamados expõem somente campos resumidos, sem descrição ou metadados internos. Ele não modifica os dados. O teste HTTP em PostgreSQL descartável cobriu cliente diferente, projeto não concedido, organização diferente, alteração de escopo, lista de projetos malformada, desativação de perfil/usuário, mudança de papel e remoção de membership. Não é prova de isolamento de todas as outras rotas do portal nem de revogação distribuída.

No Chromium, conta fictícia visualizou projeto e chamado esperados, inclusive após recarregar; a descrição interna não apareceu. O navegador ainda recebeu alertas globais por outras coleções proibidas para cliente. Os dados eram sintéticos e o banco do teste foi removido. A suíte padrão teve 363 aprovados e 79 ignorados; separadamente, o arquivo de autorização em PostgreSQL descartável teve 12 aprovados. Build, typechecks e lint direcionado passaram. Persistem revisão de endpoints antigos de detalhe/mutação, aceite, documentos, testes concorrentes e carga, além do fluxo interno e dos demais problemas operacionais. Nenhum deploy ou publicação foi feito.

### Continuidade: atomicidade da abertura de chamados

A inserção do chamado, a interação inicial e as notificações da abertura foram reunidas em transação, com revalidação e bloqueio da conta e do vínculo organizacional do autor. Em PostgreSQL descartável, a suíte de autorização passou 13/13, incluindo sucesso e reversão com falhas artificiais na interação e na notificação. Testes UI focalizados passaram 5/5. Não foram comprovadas todas as corridas envolvendo atribuições e referências, nem implementada idempotência para resposta perdida após commit. O suporte ainda não abre chamados pela interface quando os catálogos são negados; um catálogo reduzido requer autorização e isolamento testados antes da liberação. Esta alteração permanece apenas no workspace.

### Suporte com catálogo reduzido — validação posterior

Em ambiente descartável, o perfil suporte selecionou cliente e produto fictícios no catálogo reduzido, criou chamado e o reencontrou após recarga. O banco de teste confirmou os vínculos e a interação inicial. Ao simular falha do catálogo, a fila permaneceu acessível e a criação foi bloqueada. Foi identificado risco de respostas antigas de histórico após mudança de chamado, ainda pendente de correção; não se afirma validação completa da jornada de atendimento.
