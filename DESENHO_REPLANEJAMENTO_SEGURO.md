# Replanejamento de tarefas por fase — desenho para próxima implementação

## Estado atual
A interface contém somente simulação local de tarefas não concluídas com data válida. Não existe comando de aplicação em lote. A simulação não carrega visitas, não verifica feriados, não altera treinamentos ou datas da fase e não tem instantâneo transacional. Datas apresentadas dependem do workspace carregado.

## Integração com o modelo atual
- `tasks` usa `project_id`, `phase_id` textual, `organization_id`, `status` e `due_date`; fases estão em `project_phases`.
- A migração 041 serializa gravações de itens operacionais com bloqueio do projeto e impede mutações em fases concluídas. A implementação nova não deve contorná-la.
- O workspace já retorna tarefas por projeto. `project_phase_history` permite registrar a operação e seus efeitos; a auditoria deve ser transacional e minimizar dados sensíveis.
- As funções `requireProjectWorkspacePermission`/`requirePhaseManagement` existentes fazem verificação inicial fora da transação; isoladamente não garantem que uma revogação concorrente seja respeitada no commit de uma operação nova.

## Proposta do comando
1. Restringir a organização do token, validar UUID de projeto e fase, deslocamento inteiro de -365 a 365 dias corridos e lista limitada de itens. Rejeitar zero se a regra final exigir efeito real. O cliente envia um retrato explícito das tarefas elegíveis com ID, status e data esperada; o servidor não confia nas datas calculadas pelo cliente.
2. Em uma transação, revalidar e bloquear a conta e o vínculo na organização; para consultor, bloquear e revalidar a atribuição ao projeto. Definir a ordem de bloqueio única com o restante do sistema, especialmente projeto e gatilhos da migração 041, para evitar deadlocks. Verificar papel atual e sessão, tenant, vínculo da fase com o projeto e permissão de gestão. Não tratar o preflight como proteção suficiente.
3. Bloquear projeto, fase e tarefas relevantes em ordem determinística. Rejeitar fase concluída, revogação, registros alterados/inseridos/excluídos desde a prévia e referências fora do escopo; usar conflito 409 sem alterações. Definir sem ambiguidades se novas tarefas elegíveis invalidam o retrato.
4. Recalcular datas no servidor em dias de calendário, preservando concluídas e sem prazo; recusar overflow. Atualizar somente o conjunto conferido e registrar no histórico quem, quando, deslocamento, IDs e datas anteriores/novas. Atualização e histórico devem confirmar ou reverter juntos. Não mover visitas, treinamentos ou prazo da fase; avisar que conflitos e feriados não são verificados.
5. Usar idempotência persistente vinculada a organização, ator e chave por operação, com hash do pedido e constraint única. Repetir a mesma chave e corpo devolve o mesmo resultado; corpo diferente deve retornar conflito. Tratar resultado desconhecido após perda de conexão sem estimular novo comando com outra chave. Projeto precisa de migração testada, retenção definida e compatibilidade com permissões e auditoria.
6. No frontend, mostrar prévia, impacto explícito, confirmação e estado de envio, cancelar apresentação de respostas de projetos/organizações antigos e recarregar após sucesso. Recalcular prévia após conflito. Não apresentar sucesso se apenas parte das chamadas respondeu.

## Testes necessários
- Cálculo de calendário, datas inválidas, fronteiras, anos bissextos, dados ausentes e fase sem tarefas.
- PostgreSQL descartável: autorização por tenant e projeto, usuário/vínculo/atribuição revogados antes e durante a operação, fase concluída, inserção/edição/exclusão simultânea de tarefa, rollback forçado do histórico e repetição concorrente da mesma chave.
- Testes de UI para confirmação, bloqueio de cliques repetidos, mudança de contexto, falha de rede e conflito; Chromium com dados fictícios e banco isolado.
- Confirmar que visitas, treinamentos, fases e tarefas concluídas não são modificados. Testar rollback da migração e preservação dos dados existentes.

Estado: **proposta técnica; nenhum comando de alteração em lote foi implementado ou habilitado**. Também é necessária revisão de respostas tardias nas mutações já existentes do workspace: a proteção adicionada nesta rodada cobre o carregamento inicial, não toda operação assíncrona.

## Evolução da simulação local
Existe opção de mover datas simuladas que caiam no fim de semana para segunda-feira, desligada por padrão. O ajuste é por tarefa, pode modificar o intervalo entre datas e não considera feriados. Testes em navegador com gestor e consultor fictícios confirmaram cálculo e ausência de escrita; não significa que o comando mutável esteja pronto.
