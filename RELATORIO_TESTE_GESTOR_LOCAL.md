# Teste exploratório — olhar de gestor

## Escopo e método

Ensaio em ambiente de desenvolvimento e PostgreSQL **local**, sem Supabase, Vercel, clientes reais ou serviços externos. Usei Chromium automatizado para operar telas como gestor e, quando a navegação não ofereceu o caminho, chamadas HTTP autenticadas com o mesmo gestor. Inspecionei os registros locais para conferir persistência. É um teste exploratório de amostra, não homologação completa, auditoria de segurança ou teste de carga.

**Preparação técnica:** criei diretamente no PostgreSQL local uma conta fictícia `gestor.teste@example.invalid`, com papel de usuário `project_manager` e vínculo de organização `gestor`. Isso foi uma preparação do ensaio, não demonstração de que a tela de usuários cria corretamente esse vínculo. A senha é apenas para o ambiente local e deve ser trocada ou a conta desativada antes de outro uso.

## Jornada executada

1. **Entrada e clientes — pela interface:** entrei como gestor e cadastrei `TESTE - Cliente Horizonte`, segmento Varejo fictício. O cliente apareceu na carteira. Não informei CNPJ para esse cliente.
2. **Bloqueio inicial de implantação — pela interface:** ao abrir Novo Projeto, a lista obrigatória de Empresa Legada estava vazia; o cliente recém-criado aparecia na lista de Cliente SaaS, mas não tinha vínculo legado. Não consegui concluir a jornada naturalmente a partir desse cadastro.
3. **Preparação para continuar:** criei por HTTP autenticado a empresa fictícia `TESTE - Empresa Horizonte` com CNPJ de teste `00.000.000/0000-00`, e vinculei manualmente no banco o cliente à empresa legada. Esta intervenção não representa um fluxo disponível ao gestor na interface.
4. **Projeto e implantação — pela interface:** cadastrei `TESTE - Implantação Horizonte`, orçamento fictício de R$ 12.000 e previsão em fevereiro de 2027; criei uma fase, uma tarefa, um checklist obrigatório e comentário. Atribuí a tarefa ao gestor e, após recarregar, a atribuição permaneceu.
5. **Cliente 360 — pela interface:** a visão mostrou um chamado aberto, mas zero projetos, mesmo com a ligação cliente/empresa/projeto registrada. O projeto existe no banco e aparece na tela de Projetos. A consulta do Cliente 360 compara diretamente identificadores de tabelas diferentes, sem usar a ponte legada.
6. **Suporte — pela API, não pela tela:** o menu de gestor em Implantação não apresentou Fila de Chamados. Com o mesmo usuário, criei por HTTP `TESTE - Dúvida sobre carga de cadastros`, registrei interação interna e confirmei a listagem. Resultado observado: triagem, prioridade média e atribuição automática ao gestor; não foi testado atendimento completo ou resolução na interface.
7. **Produto e desenvolvimento — pela interface:** criei `TESTE - ERP Piloto` e o item `TESTE - Validar divergência na importação`, marcado como correção e origem Suporte. Ele apareceu no backlog. Tentei movê-lo para Desenvolvimento pelo botão visível: a API respondeu 403 e o item permaneceu em Backlog. O item criado nessa tela não ficou vinculado ao chamado nem ao projeto; origem Suporte, isoladamente, não prova rastreabilidade. A tela do workspace do projeto informa que o quadro de sprints ali é MVP e não persiste sprints.
8. **Central de Implantação — pela interface:** a página exibiu avisos de falha do NOC e do BI executivo. As respostas observadas foram HTTP 500: o NOC falhou numa consulta de criação automática de monitores (tipo indeterminado do parâmetro), e o BI consultou tabela `customer_health_scores` inexistente no banco local.

## Achados priorizados

### P0 — confiança na operação e nos dados

- **Prontidão contraditória:** com projeto em planejamento, nenhuma fase e checklist 0/0, o workspace exibiu “Checklist completo. Projeto apto para avançar na homologação final”, embora a leitura geral dissesse que nenhuma fase estava pronta. A mesma frase apareceu após criar uma fase pendente com checklist vazio. Não se verificou avanço real indevido neste ensaio; o problema confirmado é a mensagem de prontidão. Tratar ausência de requisitos como “não configurado”, não como concluído.
- **Cliente 360 omite projeto existente:** o projeto estava vinculado via `clients.legacy_company_id`, mas a visão apresentou zero projetos. Corrigir ponte de identificadores e isolamento de organização/atribuição nas consultas correlatas; testar com clientes distintos, projetos atribuídos e não atribuídos.
- **Indicadores sem base suficiente:** a carteira vazia exibiu score médio 100/100; após os lançamentos, o painel de carteira exibiu 88/100 e a ficha 360 exibiu 96/100 para o mesmo cliente. As métricas podem ter fórmulas diferentes, mas não ficou claro ao usuário o porquê. Tornar indisponibilidade, cobertura dos dados, período e fórmula explícitos; reconciliar indicadores antes de usá-los para decisões.
- **Central com duas falhas 500:** NOC e BI executivo não carregaram. O NOC tenta inserir monitores padrão durante um GET; o painel de playbooks criou cinco registros padrão durante a visita à central. Qualquer dado gerado automaticamente precisa ser real, identificável e introduzido por ação explícita, não confundido com monitoramento observado. Investigar também outras escritas implícitas no carregamento.

### P1 — jornada de trabalho

- **Cadastro de cliente até projeto depende de estruturas distintas:** a tela cria Cliente SaaS, enquanto Novo Projeto exige Empresa Legada; não encontrei no percurso de gestor uma forma de criar/vincular a empresa necessária. Oferecer fluxo único seguro, sem duplicar empresas e com revisão de vínculos existentes.
- **Gestor não vê suporte pelo menu observado:** o papel tinha permissão de suporte na API, mas sua navegação mostrava apenas a área de implantação. Alinhar menus, permissões e objetivos do papel; testar o atendimento ponta a ponta pela interface. A criação por HTTP não substitui esse teste.
- **Desenvolvimento mostra ação sem permissão:** o gestor conseguiu criar item de backlog pelo catálogo, mas o botão Desenvolvimento retornou 403. Esclarecer qual papel pode criar e movimentar, ocultar/desabilitar ações proibidas e apresentar erro claro.
- **Rastreabilidade:** permitir converter chamado em item de desenvolvimento preservando cliente, projeto, origem, responsável, evidência, SLA e histórico; aqui o backlog criado pela tela não teve `source_ticket_id` nem `project_id`.
- **Fase inicial numerada 0:** a primeira fase criada apareceu como “Fase 0”. Verificar regra de ordenação e convenção exibida.
- **Usuário e equipe:** a conta gestora foi preparada por SQL; confirmar se o cadastro real de usuários cria membership e permissões corretas. O próprio formulário de projeto avisa que a seleção antiga de equipe ainda não é salva.

### P2 — gestão e usabilidade

- Orientar o gestor por uma fila única de pendências: responsável, prazo, próxima ação, bloqueio, SLA e aceite.
- Separar claramente implantação de desenvolvimento de produto, mas permitir navegar de projeto/chamado para backlog, QA e release.
- Mostrar origem dos dados e última atualização nos indicadores; não apresentar “programado” ou sucesso de automação sem comprovar execução real.
- Explicar precedência de triagem, prioridade e distribuição automática de chamados; o teste atribuiu o atendimento ao próprio gestor e a regra de disponibilidade precisa ser validada com a operação.
- Melhorar acessibilidade dos formulários: diversos rótulos de campos não estão associados ao respectivo controle por `for`/`id`, dificultando navegação assistiva e testes.
- Evitar carregar recursos não autorizados: o login de gestor gerou uma chamada de auditoria HTTP 403 em segundo plano.

## Dados deixados no banco local

Foram mantidos para inspeção os registros fictícios com prefixo `TESTE -`: uma conta gestora, um cliente, uma empresa legada, um projeto, fase, tarefa, checklist, comentário, produto, item de backlog, chamado e interação. O produto e a empresa têm dados artificiais; o chamado foi criado por HTTP. Também foram criados cinco playbooks padrão automaticamente ao abrir a central. Não foram excluídos dados de usuários existentes e não foram feitos envios deliberados de e-mail ou WhatsApp.

## Não testado ou não comprovado

Não concluí aceite do cliente, conclusão integral de implantação, execução de treinamento, atendimento completo e encerramento do chamado, QA/homologação, publicação de release, cobrança, financeiro, e-mail, WhatsApp ou automações agendadas. Não foi feita validação de permissões de todos os papéis nem teste contra dados de outras organizações. As sugestões acima não foram implementadas nesta análise.
