# Análise do AgendaUse / TreinaCheck para o ERP

## Escopo e limites

O endereço https://agendause.vercel.app/ redireciona para uma tela de login; não foi acessada uma conta autenticada nem examinados dados reais. O repositório público https://github.com/Zanin23/agendause declara esse endereço como homepage. A análise abaixo usa documentação pública desse repositório e o estado do ERP no workspace. As descrições do sistema de referência são **recursos documentados**, não confirmação de funcionamento no ambiente publicado. O documento de clientes é um plano, não prova de entrega. Nenhum dado foi importado, nenhuma credencial foi utilizada e nenhum recurso novo foi implantado nesta análise.

## Recursos de maior valor

| Prioridade | Recurso documentado na referência | Situação no ERP | Adaptação recomendada |
|---|---|---|---|
| 1 | Cronograma por fases, mudança de status e remarcação de uma fase com prévia, opções de fim de semana e aviso para visitas vinculadas. [Fonte](https://raw.githubusercontent.com/Zanin23/agendause/main/docs/editar-cronograma.md) | Workspace por projeto com fases, tarefas, checklist e treinamentos; gestão de visitas e agenda está contida por segurança. | Adicionar prévia de replanejamento com datas antigas/novas, exclusão de concluídos por padrão, impacto em compromissos e confirmação. Persistir em transação com autorização de projeto, controle de concorrência e auditoria; não alterar automaticamente visitas. |
| 2 | Levantamento de processos por módulos e perguntas padrão; sugestões de módulos aceitas ou recusadas por pessoa; cópia de perguntas nos levantamentos existentes. [Fonte](https://raw.githubusercontent.com/Zanin23/agendause/main/docs/levantamento-de-processos.md) | Projetos e checklists existem; não foi comprovado um levantamento equivalente completo na jornada. | Criar diagnóstico versionado por projeto, com rascunho, questões mínimas e sugestões revisáveis; preservar respostas anteriores quando o modelo mudar. Concessão do cliente, anexos e questionário externo ficam para fase posterior. |
| 3 | Levantamento comercial antes do cronograma, com análise técnica, histórico e prévia de atividades confirmadas; deduplicação por origem. [Fonte](https://raw.githubusercontent.com/Zanin23/agendause/main/docs/levantamento-comercial.md) | Existe cadastro de cliente e projeto; a transferência estruturada comercial→implantação não foi homologada de ponta a ponta. | Criar passagem rastreável por cliente/projeto; atividades somente após revisão e aprovação, sem presumir prazos, escopo contratado ou responsáveis. Separar permissões comercial e implantação. |
| 4 | Termo de passagem para suporte e impressão. [Fonte](https://raw.githubusercontent.com/Zanin23/agendause/main/docs/editar-cronograma.md) | Existem documentos, suporte e visão limitada do portal; aceite e encerramento não foram validados integralmente. | Criar minuta interna a partir dos dados autorizados, distinguindo pendências e aceite. Só avançar para assinatura/link externo após desenho de autenticação, expiração, revogação e auditoria. Não afirmar validade jurídica sem revisão. |
| 5 | Consolidação da carteira e cronograma com visitas, atrasos e campos curatoriais, com regras de propriedade dos dados. [Fonte](https://raw.githubusercontent.com/Zanin23/agendause/main/docs/integracao-relatorio-implantacoes.md) | Há Cliente 360, dashboards e workspace; parte de relatórios/indicadores está contida e visitas restritas. | Visão gerencial de leitura com dados verificados, fórmula explícita de atraso/progresso, atualização e estados desconhecidos. Consultas escopadas; sem números demonstrativos ou integração pública aberta. |
| 6 | Cronogramas livres, preenchimento por lista e separação do relatório de implantações. [Fonte](https://raw.githubusercontent.com/Zanin23/agendause/main/docs/cronogramas-livres-e-empresas-perdidas.md) | O ERP já contém projetos e tarefas; o escopo e o modelo de cronograma livre precisam ser definidos. | Avaliar depois do fluxo principal. Importação de atividades deve ter prévia, validação e deduplicação, sem criar clientes ou poluir indicadores de implantação. |
| 7 | Relatórios de aceite com IA, com erros explícitos e controle de acesso. [Fonte](https://raw.githubusercontent.com/Zanin23/agendause/main/docs/relatorio-ia.md) | Alguns indicadores ainda requerem validação; integração externa de IA não foi homologada. | Não priorizar antes de dados confiáveis. Se adotado, resumir apenas registros autorizados, exibir fontes e falhas, exigir revisão humana, controlar custos e proteger dados pessoais. |

**Adicional em plano, não comprovado como implementado:** um painel por cliente reunindo visitas, cronograma e levantamento com indicadores de saúde. Serve como referência de experiência, mas o plano descreve agrupamento por nome; para o ERP usar IDs e vínculos de organização, nunca nomes como identidade. [Plano público](https://raw.githubusercontent.com/Zanin23/agendause/main/.lovable/plan/aba-de-clientes-hist%C3%B3rico-e-sa%C3%BAde-da-implanta%C3%A7%C3%A3o-2026-09-22.md).

## Ordem sugerida de execução

1. **Prévia de replanejamento**, começando por cálculo e apresentação sem gravar; especificar fuso e dias úteis. Depois entregar operação transacional em rodada própria.
2. **Levantamento de processos interno**, com modelos versionados, isolamento e testes antes de acesso externo.
3. **Passagem comercial e técnica**, com estados, histórico e atividades revisáveis.
4. **Termo de passagem ao suporte**, inicialmente interno e sem assinatura pública.
5. Consolidar carteira e agenda conforme permissões recuperadas e dados efetivos.

Antes do primeiro recurso mutável, revisar as regras de atribuição e concorrência. A correção da resposta atrasada do histórico da fila de suporte continua pendente e não deve ser perdida.

## Critérios gerais de entrega

- Identidade, organização, vínculo e atribuição verificados no servidor, inclusive para IDs relacionados e revogações; nenhuma ampliação das rotas contidas sem desenho específico.
- Nenhuma alteração de dados sem confirmação adequada; migração reversível, backup, testes em banco e armazenamento descartáveis, auditoria onde couber.
- Nunca tratar respostas parciais, erros ou dados ainda não verificados como sucesso ou zero. Confirmar persistência e distinguir falha de comunicação após commit.
- Datas de calendário tratadas sem deslocamento por fuso; prévia inclui impactos e concorrência. Mudanças em fases não devem remarcar visitas sem ação explícita.
- Testes unitários, interface, PostgreSQL real descartável, cenários de isolamento e jornada de navegador por perfil; resultados e limites documentados.
- Não reutilizar diretamente código, migrações, configurações, credenciais ou políticas do projeto de referência sem autorização e revisão; o repositório público não informa licença na API. Adaptar conceitos à arquitetura atual.
- Nenhuma publicação, migração em Supabase ou deploy está autorizada por esta análise.

## Primeira entrega local

Prévia de replanejamento foi adicionada aos cartões de fase, sem gravação. Usa dias corridos, exclui tarefas concluídas, mostra contagens e não ajusta compromissos. Não cobre ainda aplicação transacional, fins de semana, conflitos e feriados. Os outros três recursos aprovados seguem pendentes. Testes focalizados 6/6, typecheck frontend, lint e build passaram; navegador autenticado ainda não testado.

## Resumo interno para passagem — etapa inicial local

O workspace ganhou prévia interna somente leitura com fases, aceite registrado/verificado, pendências de tarefas/checklist obrigatório e contagens de treinamentos. Não é termo formal, não compartilha e não avalia visitas, documentos ou chamados. Não há persistência, assinatura ou encerramento; a presença do resumo não comprova prontidão. Testes UI direcionados 10/10, build/typecheck/lint passaram. Jornada em navegador autenticado ainda não validada.

## Levantamento — roteiro inicial temporário

O workspace agora apresenta perguntas básicas por módulos escolhidos explicitamente. A implementação é estritamente local e temporária: respostas não são salvas ou enviadas e serão perdidas ao sair, recarregar ou mudar de projeto. Não é um levantamento persistido/versionado ou uma aprovação. A persistência requer projeto de autorização, migração, controle de concorrência e testes antes de uso operacional.
