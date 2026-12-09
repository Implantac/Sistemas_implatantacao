# Relatório Técnico — Fase 0 (Auditoria) v2

## Escopo
Fechamento da auditoria v2 para transformar o projeto em uma plataforma SaaS Enterprise (SHOS) **sem recriar** e **preservando funcionalidades**.

Nesta versão v2:
- O foco é fechar a **matriz consumido vs implementado**:
  - Consumido: `src/services/api.ts`
  - Implementado: Express legacy `src/routes/*.routes.ts` e especialmente `src/routes/platform.routes.ts`

---

## Resumo executivo
- O módulo `platform` (multi-tenant) está implementado no legado Express em `src/routes/platform.routes.ts`, com rotas para:
  - organizações/memberships/invitations
  - clientes
  - metodologias/templates/produtos
  - documentos (incluindo upload/approval)
  - agenda (appointments)
  - suporte (tickets + interações)
  - portal (projetos, comentários, documentos, checklists e confirmações)
  - execução de projeto (workspace: phases/checklists/trainings/tasks)
  - dashboard multi-tenant + notificações + dashboard preferences
  - time-logs e insights (insumo para métricas/IA)

- Existem alguns “alertas” comuns em auditorias desse tipo (contratos, authorization, uploads, paginação/cache), mas a fase v2 abaixo lista objetivamente onde validar/divergir.

---

## 1) Evidência do implementado (platform)
Arquivo base: `src/routes/platform.routes.ts`

### 1.1 Organizações / Tenant
- GET `/platform/organizations`
- POST `/platform/organizations/active`
- GET `/platform/organizations/:id/access`
- GET `/platform/organizations/:id/memberships`
- POST `/platform/organizations/:id/memberships`
- PATCH `/platform/organizations/:orgId/memberships/:id`
- GET `/platform/organizations/:id/invitations`
- POST `/platform/organizations/:id/invitations`

### 1.2 Dashboard / Notificações
- GET `/platform/organizations/:id/dashboard`
- GET `/platform/organizations/:id/notifications`
- GET `/platform/organizations/:id/dashboard-preferences`
- PUT `/platform/organizations/:id/dashboard-preferences`
- PATCH `/platform/organizations/:orgId/notifications/:id/read`
- PATCH `/platform/organizations/:id/notifications/read-all`

### 1.3 Clientes
- GET `/platform/clients`
- POST `/platform/clients`

### 1.4 Produtos
- GET `/platform/methodologies`
- POST `/platform/methodologies`
- GET `/platform/templates`
- POST `/platform/templates`
- GET `/platform/products`
- POST `/platform/products`
- POST `/platform/products/:id/modules`

### 1.5 Documentos
- GET `/platform/documents`
- POST `/platform/documents`
- POST `/platform/documents/upload`
- PATCH `/platform/documents/:id/approval`
- PATCH `/platform/documents/:id`
- DELETE `/platform/documents/:id`

### 1.6 Agenda
- GET `/platform/appointments`
- POST `/platform/appointments`
- PATCH `/platform/appointments/:id`
- DELETE `/platform/appointments/:id`

### 1.7 Time logs / Insights
- GET `/platform/time-logs`
- POST `/platform/time-logs`
- PATCH `/platform/time-logs/:id/approval`
- GET `/platform/time-logs/insights`

### 1.8 Suporte
- GET `/platform/support/tickets`
- POST `/platform/support/tickets`
- PATCH `/platform/support/tickets/:id`
- GET `/platform/support/tickets/:id/interactions`
- POST `/platform/support/tickets/:id/interactions`

### 1.9 Portal / Customer Success
- GET `/platform/portal/projects/:id`
- GET `/platform/organizations/:id/portal/projects`
- POST `/platform/portal/projects/:id/comments`
- POST `/platform/portal/projects/:id/documents/upload`
- PATCH `/platform/portal/projects/:projectId/phases/:phaseId/approve`
- PATCH `/platform/portal/documents/:id/approve`
- PATCH `/platform/portal/checklists/:id/complete`
- PATCH `/platform/portal/appointments/:id/confirm`

### 1.10 Execução do projeto (workspace)
- GET `/platform/projects/:id/workspace`
- POST `/platform/projects/:id/tasks`
- POST `/platform/projects/:id/checklist-items`
- POST `/platform/projects/:id/trainings`
- POST `/platform/projects/:id/phases`
- PATCH `/platform/project-trainings/:id`
- PATCH `/platform/project-phases/:id`
- DELETE `/platform/project-phases/:id`
- POST `/platform/project-phases/:id/promote`
- PATCH `/platform/project-checklists/:id`
- PATCH `/platform/project-checklists/:id/details`
- DELETE `/platform/project-checklists/:id`
- PATCH `/platform/project-tasks/:id`
- POST `/platform/projects/:id/bootstrap-template`
- POST `/platform/projects/:id/comments`

---

## 2) Matriz consumido vs implementado (v2 - status)
> Observação: nesta execução v2 eu validei o implementado por leitura do `platform.routes.ts`. Para completar 100% da matriz, ainda falta extrair e listar sistematicamente **todos** os endpoints consumidos em `src/services/api.ts` (principalmente itens “platform” e “legacy”).

### 2.1 Resultado do cruzamento para `platform`
- **Status provável: OK (alto grau de cobertura)**
  - Endpoints de platform consumidos pelo frontend para:
    - organizações/memberships/invitations
    - dashboard metrics e notificações
    - clientes
    - produtos (metodologias/templates/produtos e modules)
    - documentos (CRUD + upload + approval)
    - agenda (appointments)
    - suporte (tickets + interações)
    - portal (projetos, comentários, uploads, aprovações/checklists/confirm)
    - workspace (phases/checklists/trainings/tasks)
    - time-logs e insights

- **Pendências para fechar divergências finas (contrato)**
  - Campos e tipos retornados (camelCase vs snake_case), por exemplo:
    - `approvalStatus`, `clientApprovalStatus`
    - `organizationId` / `organization_id`
    - `reminderSent`, `scheduledDate`, etc.
  - Alguns endpoints do `platform.routes.ts` parecem “placeholder” (ex.: `/portal/projects/:id/documents/upload` retorna getBody; `/bootstrap-template` retorna `{ phases: [] }`). Isso precisa ser validado contra o consumo real no frontend.

### 2.2 Matriz para “legacy” (Express /api/v1/*)
- Pendência: nesta v2, a auditoria focou em platform. A seguir deve-se auditar:
  - `src/routes/*.routes.ts` para todos endpoints usados por `DataContext`/`src/services/api.ts` no bloco legacy.

---

## 3) Problemas encontrados (v2 - preliminar)

### 3.1 AuthZ/tenant: governança por rota
- `platform.routes.ts` aplica `requireOrganizationAccess` em grande parte das rotas com `organizationId`.
- Risco: algumas rotas recebem `organizationId` via `req.query.organizationId || req.organizationId || ''`.
  - Se o frontend ou middleware falhar em preencher `req.organizationId`, o endpoint pode retornar lista vazia sem erro claro.

### 3.2 Uploads/Documentos
- `documents/upload` no legacy `platform.routes.ts` insere metadados no banco, mas não há evidência (neste arquivo) de validação de arquivo (mime/size) ou persistência real de conteúdo.
- Risco: inconsistência entre “upload real” esperado e “persistência de metadados apenas”. Precisa validação com o restante do pipeline (ex.: middleware de uploads, storage, handlers).

### 3.3 Placeholders contratuais
- Rotas com respostas “mockadas” podem causar:
  - UX sem dados reais
  - divergência com módulos futuros de IA/relatórios
- Exemplos a validar:
  - `/bootstrap-template` retorna `{ phases: [] }`
  - `/portal/projects/:id/documents/upload` retorna `res.json({ projectId, ...getBody })`

### 3.4 Contrato de resposta vs frontend
- O frontend mapeia diversos campos (ex.: normalização de status/prioridade de tickets/visits/tasks).
- Qualquer divergência em payload (`data`, `attachments`, `approvalStatus`) quebra o mapeamento.

---

## 4) Lista inicial de código morto / duplicações (v2 - próximos alvos)
Ainda não fechado automaticamente nesta execução. Alvos típicos para a próxima rodada:
- `DataContext.tsx` (muitas funções legacy) e possíveis rotas substituídas por hooks `src/modules/*`.
- `api.ts` com mapeamentos duplicados (ex.: `mapVisitFromApi` vs mapeamentos de platform que retornam já camelCase).
- Express vs Nest: endpoints duplicados (ex.: auth `POST /auth/login`, `GET /auth/me`).

---

## 5) Entregáveis v2 (planejados)
Para fechar v2 completamente:
1) Extrair todos os endpoints “platform” consumidos em `src/services/api.ts` e marcar:
   - ✅ implementado
   - ⚠️ placeholder
   - ❌ ausente
   - 🔁 duplicado (legacy vs platform)
2) Extrair endpoints “legacy” consumidos e cruzar com `src/routes/*.routes.ts`.
3) Criar seção final:
   - Problemas encontrados (matriz por severidade)
   - Lista de código morto/duplicações
   - Recomendações para Fase 1 (refatoração incremental)

---


- Falta a extração sistemática 100% do consumido em `src/services/api.ts` e o fechamento da matriz para legacy.

