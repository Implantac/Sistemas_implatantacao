# Revisão exploratória — jornada de implantação

## Conclusão executiva

**O sistema ainda não está pronto para ser usado como fonte única de operação de implantação.** A revisão encontrou dados demonstrativos apresentados como indicadores reais, aprovação de horas que informa sucesso sem persistir, agenda que não detecta os conflitos prometidos e exposição, ao consultor, de apontamentos e compromissos de um projeto que não lhe foi atribuído. São pontos prioritários antes de homologação operacional.

Esta foi uma **revisão exploratória representativa, não uma auditoria exaustiva nem homologação integral**. As observações referem-se ao projeto local e à cópia de teste, não demonstram o estado do PR, Supabase ou Vercel. Nenhuma correção de produto foi feita durante esta revisão.

## Método e segurança do ensaio

- Executei a interface em Chromium e a API local sobre uma **cópia descartável** do PostgreSQL local; não usei banco de produção. Testei como gestor e como consultor fictício atribuído a um projeto. Preparei o consultor e sua atribuição diretamente no banco da cópia; isso não valida a criação real de usuários pela interface.
- Naveguei por dashboard, central, clientes, projetos, tarefas, agenda, horas, visitas, timeline, riscos, chamados, treinamentos, relatórios, analytics, metodologia e documentação. Navegar por uma tela não equivale a testar todas as suas funções.
- Usei dados fictícios para alterar checklist, registrar treinamento, criar dois compromissos sobrepostos, lançar horas, tentar aprová-las e abrir chamado. Também criei um projeto fictício sem atribuição ao consultor e registros de agenda e horas desse projeto para verificar visibilidade.
- O navegador bloqueou acessos externos e o SMTP do servidor de ensaio foi direcionado a uma porta local sem serviço. Não testei envio de mensagens, upload nem integrações externas. Não há prova de isolamento de toda conexão externa possível do servidor; nenhuma chamada externa foi intencionalmente acionada.
- Processos de ensaio foram encerrados e os bancos descartáveis removidos. A cópia, que incluía dados existentes, não foi exportada para este relatório. Não foram feitas migrações, push, merge ou implantação.

## Jornada: o que foi efetivamente observado

| Etapa | Resultado |
|---|---|
| Login | Gestor e consultor fictício acessaram a interface. Ambos provocaram uma requisição de auditoria com HTTP 403 em segundo plano. |
| Projetos | O projeto atribuído foi listado e aberto no workspace. O consultor não viu o projeto fictício não atribuído na lista de projetos. |
| Checklist | O gestor concluiu um item; ele permaneceu concluído ao voltar ao workspace. A mensagem de Go Live lembrou que também são necessários fases, tarefas, treinamentos e aceite. |
| Fase | Tentativa de passar diretamente de pendente para concluída retornou 409 e não alterou a fase. A mensagem exibida, contudo, dizia que fases concluídas não podem ser reabertas, embora a operação fosse de conclusão. Não testei todas as transições ou o aceite do cliente. |
| Treinamento | A criação rápida no workspace persistiu e apareceu na fase e no Cliente 360. Sem data informada, a tela mostrou treinamento agendado para o dia do relógio do servidor; a agenda consolidada permanecia vazia antes de eu criar compromissos manualmente. Não foi testada a conclusão do treinamento. |
| Agenda | Dois compromissos para o mesmo consultor, data e horário foram salvos. A tela mostrou zero conflitos e a data como `Invalid Date`. A verificação no banco da cópia confirmou os dois registros na data pretendida. |
| Horas | Um apontamento de 1,5 hora foi salvo e exibido. A seleção de fase permaneceu sem opções para um projeto que tinha fase. A tentativa de aprovação exibiu sucesso, mas o lançamento continuou `pending`, inclusive após recarregar. |
| Suporte | O gestor abriu um chamado fictício pela interface; ele apareceu na fila. Não testei resolução, encerramento ou comunicação com cliente. |
| Cliente 360 | A ficha do cliente vinculado mostrou os projetos e o treinamento fictício, confirmando essa amostra da ponte cliente–empresa–projeto. Não comprova todas as permissões ou casos de múltiplos clientes. |
| Visitas | A central mostrou explicitamente que a criação está temporariamente indisponível; para o consultor, o acesso estava temporariamente restrito. Não houve teste de criação de visita pela interface. |
| Documentos | A biblioteca e a matriz de pendências foram abertas; não houve upload, aprovação documental ou aceite de cliente. |

## Achados prioritários

### P0 — confiança e segurança

**1. Dashboard executivo apresenta dados simulados como operacionais.**

No navegador, gestor e consultor viram, por exemplo, 24 usuários online, uptime de 99,8%, produtividade com nomes e atividades de exemplo e monitor em tempo real. `src/components/dashboard/TeamProductivity.tsx` contém equipe e produtividade fixas; `src/components/dashboard/RealTimeMonitor.tsx` inicializa métricas artificiais e as altera com `Math.random()`. Foram observados outros exemplos estáticos no código do dashboard. Isso não é uma medição real nem deve orientar decisão operacional. O painel da Central de Implantação, por contraste, informa as limitações de seus indicadores.

**Recomendação:** retirar ou desativar dados demonstrativos dos painéis operacionais; disponibilizar somente métricas com origem, período e escopo verificáveis. Testar também as outras abas e perfis antes de reativá-los.

**2. Aprovação de horas reporta sucesso sem registrar aprovação.**

Após salvar 1,5 hora, cliquei em Aprovar: a interface anunciou atualização, mas o item permaneceu `pending` após recarga. O endpoint `PATCH /platform/time-logs/:id/approval` em `src/routes/platform.routes.ts` retorna o status solicitado sem gravá-lo; a listagem fornece `pending` fixo. As métricas de aprovado, previsto e desvio também incluem valores fixos ou vazios no endpoint de insights. O resultado não serve como comprovação de aprovação ou base de faturamento.

**Recomendação:** suspender a ação e as métricas não verificadas até existir modelo persistente, autorização apropriada, histórico/auditoria, transação e testes de concorrência. Não presumir que uma aprovação prévia foi registrada.

**3. Consultor visualiza dados de projeto sem atribuição em agenda e horas.**

Criei apenas na cópia um segundo projeto, sem atribuição ao consultor, e um compromisso e apontamento fictícios vinculados a ele. O projeto não apareceu na lista de projetos do consultor, mas os textos desses registros apareceram nas telas Agenda e Horas. As consultas correspondentes em `src/routes/platform.routes.ts` filtram por organização, não por atribuição ao projeto. A interface também mostrou ações nesses registros; não executei alterações como consultor, portanto não afirmo que todas essas ações tenham sido autorizadas ou persistidas.

**Recomendação:** definir e aplicar escopo por projeto e papel nas leituras e gravações, incluindo registros sem projeto, referências entre cliente/projeto/consultor e revogação; testar mesma organização com e sem atribuição e organizações diferentes. Não generalizar este teste para toda a aplicação.

### P1 — jornada de implantação

**4. Agenda promete conflito, mas não o detecta; datas aparecem inválidas.**

Dois compromissos idênticos foram gravados e o painel mostrou zero conflitos. A listagem de `GET /platform/appointments` retorna `conflictCount = 0` e lista vazia de conflitos; o POST não realiza essa verificação. A data armazenada no banco estava correta, mas a interface mostrou `Invalid Date`, afetando o acompanhamento. Isso não comprova a política desejada para sobreposição: pode ser bloqueio ou alerta, mas a tela atual afirma uma validação que não ocorre.

**Recomendação:** implementar detecção consistente também em criação e reagendamento, com testes de sobreposição concorrente e fronteiras de duração; definir tratamento de data sem conversão de fuso indevida e testar a serialização real da API.

**5. Horas não permitem selecionar a fase existente e indicadores de capacidade são incompletos.**

Ao selecionar o projeto que tinha uma fase no workspace, o seletor de fase ficou somente em “Selecione uma fase”. `TimeLogsPanel.tsx` obtém as opções de `project.phases`; nessa amostra, a fonte carregada não trouxe a fase operacional. O lançamento sem fase funcionou, mas não comprova a decomposição por fase. Os insights retornam zeros e listas vazias para partes da capacidade.

**Recomendação:** carregar fases operacionais autorizadas, validar os vínculos no servidor e diferenciar ausência de dados de valor zero.

**6. Treinamento e agenda não formam uma agenda única comprovada.**

O treinamento rápido criado na fase apareceu no workspace e Cliente 360, mas não gerou item na tela de Agenda na amostra; sem data, o servidor preencheu a data corrente. Portanto, o usuário pode acreditar que agendou um atendimento para um horário ou consultor quando esses dados não foram informados. O teste não verificou notificações nem presença do cliente.

**Recomendação:** esclarecer se treinamento é registro separado ou compromisso; exigir ou explicitar data, horário, responsável e confirmação conforme a regra de negócio, e integrar ou diferenciar os fluxos de forma visível.

**7. Relatórios e analytics aparecem no menu do gestor, mas a tela nega acesso com explicação contraditória.**

Para o usuário `project_manager`, ambas informaram que somente administradores e gerentes de projeto podem acessá-las. O menu permite essas seções ao perfil de implantação, mas `canViewProjectFinancials` permite apenas administrador e financeiro. Ao abrir relatórios, foram observadas chamadas 404 a templates/agendamentos de relatórios de visitas, inclusive embora a tela exibisse acesso restrito.

**Recomendação:** alinhar política de acesso, texto e menu; separar relatórios operacionais de dados financeiros e não buscar recursos não autorizados ou rotas inexistentes.

**8. Feedback de conclusão de fase não explica a recusa observada.**

A tentativa de marcar a fase pendente como concluída foi corretamente recusada com HTTP 409, mas a mensagem dizia que fases concluídas não podem ser reabertas. Assim, não informa ao gestor o próximo passo ou pré-requisito. O ensaio não comprova qual seria a transição correta em todos os casos.

**9. Visitas seguem contidas e não cobrem a jornada operacional pela central.**

A criação na central e o acesso do consultor estão bloqueados provisoriamente; comentários de visita também têm componente não integrado a uma tela identificada em revisão anterior. Essa contenção evita assumir segurança inexistente, mas impede uma rotina legítima de visita. Os anexos antigos de comentários permanecem indisponíveis na interface.

### P2 — clareza, acessibilidade e manutenção

- A primeira fase aparece como **Fase 0**; revisar convenção de numeração para o usuário.
- `Timeline` exibiu zero atividades na amostra, apesar de existir histórico de projeto; investigar fonte, escopo e falha versus vazio antes de interpretá-la como ausência de trabalho.
- O login de ambos os perfis gerou HTTP 403 em `/api/v1/audit-logs`; evitar a consulta indevida ou apresentar apenas o que o papel pode usar.
- A tela de horas apresenta data ISO completa; melhorar apresentação local sem alterar a data real. Vários formulários não têm associação consistente de rótulos aos controles.
- Não interpretar pontuações de saúde e oportunidade como fatos validados: fórmulas, cobertura e dados ausentes precisam ser explicitados e revisados com a operação.

## Verificações técnicas

- Integração PostgreSQL dedicada: **61/61 aprovados** em outro clone descartável nesta revisão. Esses testes cobrem somente os cenários implementados na suíte, não todos os achados acima.
- `npm run lint`: **0 erros, 1 aviso** de diretiva ESLint não utilizada em `apps/api/src/presentation/modules/auth.module.ts`.
- Na rodada imediatamente anterior, sem mudança de código desde então: suíte padrão **168 aprovados / 64 ignorados**, build e typechecks aprovados. Não confundir testes ignorados com testes aprovados.

## O que permanece sem comprovação

Não completei um ciclo integral desde cadastro inicial até aceite do cliente e encerramento; não testei importação/carga real, upload e recuperação de documentos, conclusão de treinamento, faturamento, financeiro, e-mail, WhatsApp, automações agendadas, concorrência de usuários em produção, dispositivos móveis, acessibilidade assistiva, backup completo com documentos ou recuperação de desastre. Não auditei todos os papéis, endpoints, tenants e integrações. A proteção de escopo não deve ser considerada global a partir desta amostra.

## Sequência recomendada

1. Conter informações simuladas e a falsa aprovação de horas; evitar que usuários dependam desses resultados.
2. Restringir agenda e horas ao escopo autorizado e validar referências com testes por atribuição e tenant.
3. Corrigir datas e implementar política explícita e concorrente de conflitos na agenda.
4. Reconciliar projeto/fase/tarefa/horas e treinamento/agenda; corrigir mensagens e permissões de relatórios.
5. Reexecutar jornada completa em ambiente isolado com papéis reais de implantação e cliente, incluindo aceite, encerramento, recuperação e testes de falha. Depois revisar o PR e preparar implantação apenas mediante autorização.
