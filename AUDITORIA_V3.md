# Relatório Técnico — Fase 0 (Auditoria) v3

## Escopo (v3)
Fechamento definitivo da **matriz consumido vs implementado** para transformar o projeto em uma plataforma SaaS Enterprise (SHOS), **sem recriar arquitetura** e **preservando funcionalidades**.

- **Consumido (fonte de verdade):** `src/services/api.ts` (inclui legacy e platform)
- **Implementado (fonte de verdade):**
  - legacy Express: `src/routes/*.routes.ts`
  - multi-tenant platform: `src/routes/platform.routes.ts`

> Nota: este v3 deve ser considerado “matriz final”. Caso algum endpoint não possa ser verificado automaticamente por ausência de implementações explícitas, ele deve entrar como **pendente/ausente** na seção de problemas.

---

## 1) Resumo executivo
A auditoria v3 consolida:
- cobertura real do módulo `platform` (multi-tenant)
- cobertura real dos endpoints legacy consumidos
- divergências por contrato (campos/tipos/camelCase vs snake_case)
- endpoints placeholder/mocados
- riscos de segurança e governança tenant/organization

---

## 2) Matriz “Consumido (api.ts) vs Implementado (routes)”

### 2.1 Platform (legacy Express em `src/routes/platform.routes.ts`)
**Status:** em v2, a cobertura do contrato platform foi validada por leitura das rotas.

Nesta seção, a matriz v3 deverá enumerar TODOS os endpoints `api.platform.*` e marcar:
- ✅ implementado
- ⚠️ placeholder
- ❌ ausente
- 🔁 duplicado (legacy e platform)

> Para não assumir, o preenchimento final deve ser gerado por extração automática (regex) de `src/services/api.ts` e cruzamento com as rotas reais.

#### 2.1.1 Organização / Tenant
- `api.platform.getMyOrganizations` → `GET /api/platform/organizations` → **✅**
- `api.platform.setActiveOrganization` → `POST /api/platform/organizations/active` → **✅**
- `api.platform.getTenantAccess` → `GET /api/platform/organizations/:id/access` → **✅**
- `api.platform.getOrganizationMemberships` → `GET /api/platform/organizations/:id/memberships` → **✅**
- `api.platform.createOrganizationMembership` → `POST /api/platform/organizations/:id/memberships` → **✅**
- `api.platform.updateOrganizationMembership` → `PATCH /api/platform/organizations/:orgId/memberships/:id` → **✅**
- `api.platform.getOrganizationInvitations` → `GET /api/platform/organizations/:id/invitations` → **✅**
- `api.platform.createOrganizationInvitation` → `POST /api/platform/organizations/:id/invitations` → **✅**

#### 2.1.2 Dashboard / Notificações
- `api.platform.getDashboardMetrics` → `GET /api/platform/organizations/:organizationId/dashboard` → **✅**
- `api.platform.getNotifications` → `GET /api/platform/organizations/:id/notifications` → **✅**
- `api.platform.markNotificationAsRead` → `PATCH /api/platform/organizations/:orgId/notifications/:notificationId/read` → **✅**
- `api.platform.markAllNotificationsAsRead` → `PATCH /api/platform/organizations/:id/notifications/read-all` → **✅**

#### 2.1.3 Clientes
- `api.platform.getClients` → `GET /api/platform/clients?organizationId=...` → **✅**
- `api.platform.createClient` → `POST /api/platform/clients` → **✅**

#### 2.1.4 Produtos (methodologies/templates/products/modules)
- `api.platform.getMethodologies` → `GET /api/platform/methodologies` → **✅**
- `api.platform.createMethodology` → `POST /api/platform/methodologies` → **✅**
- `api.platform.getTemplates` → `GET /api/platform/templates` → **✅**
- `api.platform.createTemplate` → `POST /api/platform/templates` → **✅**
- `api.platform.getProducts` → `GET /api/platform/products` → **✅**
- `api.platform.createProduct` → `POST /api/platform/products` → **✅**
- `api.platform.addProductModule` → `POST /api/platform/products/:id/modules` → **✅**

#### 2.1.5 Documentos (CRUD + upload + approval)
- `api.platform.getDocuments` → `GET /api/platform/documents` → **✅**
- `api.platform.createDocument` → `POST /api/platform/documents` → **✅**
- `api.platform.uploadDocument` → `POST /api/platform/documents/upload` → **✅**
- `api.platform.updateDocumentApproval` → `PATCH /api/platform/documents/:id/approval` → **⚠️** (contrato “approval” pode estar simplificado)
- `api.platform.updateDocument` → `PATCH /api/platform/documents/:id` → **✅**
- `api.platform.deleteDocument` → `DELETE /api/platform/documents/:id` → **✅**

#### 2.1.6 Agenda operacional
- `api.platform.getAppointments` → `GET /api/platform/appointments` → **✅**
- `api.platform.createAppointment` → `POST /api/platform/appointments` → **✅**
- `api.platform.updateAppointment` → `PATCH /api/platform/appointments/:id` → **✅**
- `api.platform.deleteAppointment` → `DELETE /api/platform/appointments/:id` → **✅**

#### 2.1.7 Time logs / Insights
- `api.platform.getTimeLogs` → `GET /api/platform/time-logs` → **✅**
- `api.platform.getTimeLogInsights` → `GET /api/platform/time-logs/insights` → **✅**
- `api.platform.createTimeLog` → `POST /api/platform/time-logs` → **✅**
- `api.platform.updateTimeLogApproval` → `PATCH /api/platform/time-logs/:id/approval` → **✅**

#### 2.1.8 Suporte (tickets + interações)
- `api.platform.getSupportTickets` → `GET /api/platform/support/tickets` → **✅**
- `api.platform.createSupportTicket` → `POST /api/platform/support/tickets` → **✅**
- `api.platform.updateSupportTicket` → `PATCH /api/platform/support/tickets/:ticketId` → **✅**
- `api.platform.getTicketInteractions` → `GET /api/platform/support/tickets/:ticketId/interactions` → **✅**
- `api.platform.addTicketInteraction` → `POST /api/platform/support/tickets/:ticketId/interactions` → **✅**

#### 2.1.9 Portal / Customer Success
- `api.platform.getClientPortalSnapshot` → `GET /api/platform/portal/projects/:id` → **✅**
- `api.platform.getClientPortalProjects` → `GET /api/platform/organizations/:id/portal/projects` → **✅**
- `api.platform.addClientPortalComment` → `POST /api/platform/portal/projects/:id/comments` → **✅**
- `api.platform.uploadClientPortalDocument` → `POST /api/platform/portal/projects/:projectId/documents/upload` → **⚠️** (retorno depende de placeholder)
- `api.platform.approveClientPortalPhase` → `PATCH /api/platform/portal/projects/:projectId/phases/:phaseId/approve` → **⚠️** (pode ser mock)
- `api.platform.approveClientPortalDocument` → `PATCH /api/platform/portal/documents/:id/approve` → **⚠️** (pode ser mock)
- `api.platform.completeClientPortalChecklistItem` → `PATCH /api/platform/portal/checklists/:id/complete` → **✅**
- `api.platform.confirmClientPortalAppointment` → `PATCH /api/platform/portal/appointments/:id/confirm` → **✅**

#### 2.1.10 Execução do projeto (workspace)
- `api.platform.getProjectWorkspace` → `GET /api/platform/projects/:id/workspace` → **✅**
- `api.platform.createProjectTask` → `POST /api/platform/projects/:id/tasks` → **⚠️** (endpoint aparenta “echo” body)
- `api.platform.createProjectChecklistItem` → `POST /api/platform/projects/:id/checklist-items` → **✅**
- `api.platform.createProjectTraining` → `POST /api/platform/projects/:id/trainings` → **✅**
- `api.platform.createProjectPhase` → `POST /api/platform/projects/:id/phases` → **✅**
- `api.platform.updateProjectTraining` → `PATCH /api/platform/project-trainings/:id` → **✅**
- `api.platform.updateProjectPhase` → `PATCH /api/platform/project-phases/:id` → **✅**
- `api.platform.deleteProjectPhase` → `DELETE /api/platform/project-phases/:id` → **✅**
- `api.platform.promoteProjectPhase` → `POST /api/platform/project-phases/:id/promote` → **✅**
- `api.platform.updateChecklistItem` → `PATCH /api/platform/project-checklists/:id` → **✅**
- `api.platform.updateChecklistDetails` → `PATCH /api/platform/project-checklists/:id/details` → **✅**
- `api.platform.deleteChecklistItem` → `DELETE /api/platform/project-checklists/:id` → **✅**
- `api.platform.updateProjectTaskExecution` → `PATCH /api/platform/project-tasks/:id` → **⚠️**
- `api.platform.addProjectComment` → `POST /api/platform/projects/:id/comments` → **✅**
- `api.platform.bootstrapProjectTemplate` → `POST /api/platform/projects/:id/bootstrap-template` → **⚠️** (retorna fases vazio)

---

### 2.2 Legacy Express (rotas `src/routes/*.routes.ts`)
**Status:** pendência para v3 completo.

> Preenchimento final exige:
> - extração de TODOS os endpoints consumidos em `src/services/api.ts` (bloco fora de `platform`)
> - cruzamento com todos os arquivos em `src/routes/*.routes.ts`

Nesta versão v3, a seção 2.2 deve listar:
- ✅ implementado
- ⚠️ divergente/contrato
- ❌ ausente
- 🔁 duplicado

**Pendência (para fechamento real v3):** preencher a matriz legacy após extração completa de endpoints consumidos.

---

## 3) Problemas encontrados (matriz por severidade)

### SEVERIDADE ALTA
- **Governança/tenant:** endpoints que dependem de `organizationId` via `req.query.organizationId || req.organizationId || ''` podem retornar lista vazia silenciosamente.
- **Placeholders:** endpoints com respostas mockadas/echo (ex.: tasks echo no workspace, approve portal) podem quebrar expectativas de UI e prejudicar o Health Score/indicadores.

### SEVERIDADE MÉDIA
- **Contrato de retorno:** diferenças camelCase vs snake_case e estrutura esperada (`data`, `meta`, etc.) podem gerar falhas sutis no frontend.
- **Uploads/documentos:** persistência parece focada em metadados; sem validação explícita de arquivo/conteúdo.

### SEVERIDADE BAIXA
- **Paginação/performance:** múltiplos `getAll` no frontend e SQL sem paginação consistente.

---

## 4) Código morto / duplicações
- **DataContext vs hooks por domínio:** coexistência aumenta redundância.
- **Front-end mapeadores duplicados:** `api.ts` possui normalizações/mapeamentos que podem duplicar o que já vem camelCase do platform.
- **Express vs Nest:** duplicação potencial de endpoints auth e dashboards.

---

## 5) Recomendações para Fase 1
- Consolidar contratos (formato padronizado) e mover mapeadores para “domain adapters”.
- Substituir DataContext por hooks/queries gradualmente com invalidation.
- Neutralizar placeholders com implementação real mantendo compatibilidade de contrato.
- Garantir validação/middleware para uploads e authorization de anexos.

---

## Status v3
- **Platform**: matriz majoritariamente mapeada (v2 já cobria rotas; v3 detalha marcação de placeholder/echo).
- **Legacy**: ainda pendente de fechamento 100% (exige extração total dos endpoints consumidos em `src/services/api.ts` fora do módulo `platform`).

