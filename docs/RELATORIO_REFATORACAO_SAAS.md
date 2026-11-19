# Relatorio de Refatoracao SaaS B2B

Data: 2026-06-02

## Objetivo

Evoluir o projeto para uma plataforma SaaS B2B voltada a Software Houses, com foco em clientes, implantacao, suporte, pos-venda, projetos, agenda, documentos, indicadores e governanca multiempresa.

## Achados principais

- A aplicacao principal esta em Vite + React + backend Express dentro de `src`.
- Existe uma arquitetura paralela em `apps/api` com NestJS + Prisma, fora dos scripts principais e com erros de TypeScript/decorators. Essa estrutura deve ser consolidada ou removida em uma etapa controlada.
- `src/server.ts` concentrava muitos endpoints `platform/*` mockados, retornando arrays vazios ou `stub-id`.
- O banco local ja possui tabelas reais para boa parte da plataforma: `organizations`, `organization_memberships`, `clients`, `implementation_methodologies`, `implementation_templates`, `documents`, `appointments`, `time_logs`, `trainings`, `project_phases`, `project_checklists`, `client_portal_comments` e outras.
- Havia uma excecao publica ampla em `requireAuth` para `GET /api/v1/platform/organizations/`, que acabava liberando tambem rotas internas como `/organizations/:id/access`.

## Removido ou consolidado

- Removido de `src/server.ts` o bloco grande de stubs `platform/*`.
- Consolidado o atendimento das rotas de plataforma em `src/routes/platform.routes.ts`.
- Removida a excecao publica ampla de `GET /api/v1/platform/organizations/` em `src/middlewares/requireAuth.ts`.

## Reorganizado

- `src/server.ts` agora monta `platformRoutes` em `/api/v1/platform`.
- As rotas de plataforma ficaram agrupadas por dominio operacional:
  - organizacoes e memberships
  - clientes
  - metodologias e templates
  - documentos
  - agenda
  - horas
  - visitas
  - portal do cliente
  - workspace de projeto
  - dashboard operacional

## Melhorias no backend

- Endpoints principais de plataforma passaram a consultar tabelas reais do PostgreSQL.
- Acesso por organizacao passou a verificar `organization_memberships`.
- Permissoes por papel de tenant foram centralizadas em `ROLE_PERMISSIONS`.
- `tsconfig.node.json` agora valida apenas o backend Express ativo, sem misturar frontend TSX nem o backend NestJS paralelo.
- Dashboard por organizacao passou a calcular metricas basicas reais.
- Clientes, metodologias, templates, documentos, agenda, horas e visitas passaram a ter rotas reais de listagem e criacao.
- Workspace de projeto passou a retornar projeto, fases, checklist, treinamentos, comentarios, historico e tarefas a partir do banco.
- Rotas sensiveis de organizacao voltaram a exigir JWT.
- Produtos/Sistemas ganharam schema e rotas reais em `/api/v1/platform/products`.
- Suporte tecnico ganhou schema e rotas reais em `/api/v1/platform/support/tickets`.
- Chamados agora suportam prioridade, status, categoria, cliente, produto, responsavel, SLA, primeira resposta, resolucao e interacoes.

## Melhorias no frontend

- Nenhuma reorganizacao fisica profunda foi aplicada nesta etapa para evitar quebra ampla.
- `src/services/api.ts` ganhou contratos reais para produtos, modulos, chamados e interacoes de suporte.
- Criada a tela `ProductCatalog`, com listagem de produtos/sistemas, resumo de ativos/modulos/SLA medio, cadastro de produto e cadastro de modulo.
- Criada a tela `SupportTicketQueue`, com fila de chamados, filtros por status/prioridade, abertura de chamado, atualizacao de status e historico de interacoes.
- O menu principal passou a expor `Produtos` e `Suporte` com controle por permissoes `products:view` e `support:view`.
- `src/App.tsx` passou a montar as novas telas com `TenantAccessGate`, preservando o fluxo de acesso multi-tenant.

## Migrations e dados

- `migrations/010_rbac.cjs` foi reescrita para ser idempotente e executavel, corrigindo falha causada por `pgm.createTable` combinado com `pgm.db.query` antes da materializacao da tabela.
- `migrations/014_software_house_domains.cjs` foi criada com tabelas para produtos, modulos de produto, chamados, interacoes, anexos e acoes de sucesso do cliente.
- O schema local existente ja contem muitas tabelas esperadas para a plataforma.
- A migration 014 semeia os produtos padrao por organizacao: ERP USE SISTEMAS, PDV, USE CLOUD, USE COMMERCE, AGROTECH USE, ERP + WMS integrado e CRM.
- Ainda ha duas fontes de schema/migration: `migrations/` e `supabase/migrations/`. Isso precisa ser consolidado em etapa propria.

## Funcionalidades preservadas

- Login, autenticacao JWT, rotas Express existentes, dashboard legado, empresas, usuarios, projetos, tarefas, riscos, visitas, treinamentos, notificacoes, feedbacks, radar e micro automacoes.
- Contratos frontend existentes de `api.platform.*`.

## Funcionalidades novas ou preparadas

- Rotas reais para a camada SaaS operacional.
- Base para RBAC por tenant.
- Base para dashboard executivo por organizacao.
- Base para portal do cliente com fases, documentos, checklist e comentarios.
- Cadastro e consulta de produtos/sistemas por tenant.
- Fila de suporte tecnico com chamados e historico de interacoes.
- Estrutura de pos-venda/customer success no banco para futuras telas.
- Telas operacionais para produtos/sistemas e suporte tecnico integradas ao menu SaaS.

## Problemas pendentes

- `apps/api` NestJS/Prisma permanece como arquitetura paralela e possui erros proprios de TypeScript/decorators.
- `apps/api` agora esta fora do `tsconfig.node` oficial do projeto principal, mas ainda precisa ser removido/arquivado ou migrado em decisao arquitetural separada.
- Ainda existem componentes frontend grandes e organizacao por `components/*`; a migracao para `src/modules/*` deve ser feita por dominio.
- Suporte tecnico/chamados ja possui tabela, rotas e tela inicial; ainda precisa de regras completas de SLA, anexos e automacoes.
- Pos-venda possui tabela base para acoes; ainda precisa de rotas completas, indicadores e tela dedicada.
- Algumas rotas de workspace ainda usam fallback compatível quando a regra completa exige fluxo maior.
- Auditoria ainda nao cobre todas as acoes importantes da plataforma.
- Os arquivos de migration usam prefixos numericos simples e geram avisos `Can't determine timestamp`; a execucao funciona, mas o padrao deveria ser normalizado.

## Validacoes executadas

- `npx tsc --noEmit -p tsconfig.app.json`: passou.
- `npx tsc --noEmit -p tsconfig.node.json`: passou.
- `npm run build`: passou.
- Teste HTTP em memoria com JWT para endpoints principais de plataforma: passou com status 200.
- `npm run pg:migrate`: passou e registrou 14 migrations.
- Teste HTTP em memoria para produtos e chamados: passou; o chamado de validacao criado no teste foi removido do banco.
- Vite local iniciado em `http://127.0.0.1:5175/` e respondeu HTTP 200.
- O navegador integrado da sessao nao estava disponivel (`iab` indisponivel), entao a verificacao visual interativa ficou pendente.

## Proximos passos recomendados

1. Consolidar oficialmente o backend Express e arquivar/remover `apps/api` ou migrar tudo para NestJS em uma decisao unica.
2. Completar suporte tecnico com anexos, SLA calculado, automacoes e indicadores.
3. Vincular produtos/sistemas a clientes, implantacoes, templates e SLAs.
4. Consolidar migrations em uma unica estrategia.
5. Migrar frontend gradualmente para `src/modules/*`, com `shared/` para componentes, hooks, tipos e servicos.
6. Adicionar auditoria nas rotas mutaveis de plataforma.
7. Introduzir testes de integracao para `platform.routes.ts`.
8. Revisar `JWT_SECRET`, logs e rate limit para ambiente de producao.
