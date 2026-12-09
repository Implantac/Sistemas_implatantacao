# FASE 1 — RELATÓRIO TÉCNICO (SaaS Enterprise / SHOS)

Data: 2026-06-08

## 1) Escopo e regras (conforme missão)
- Não recriar o projeto.
- Preservar funcionalidades úteis.
- Não criar arquiteturas paralelas.
- Não duplicar funcionalidades.
- Refatorar/organizar/melhorar/escala de forma incremental.

Este documento consolida o que foi possível auditar com acesso ao código-fonte atual do repo, preparando o terreno para a FASE 2.

## 2) Estado atual — visão de alto nível

### 2.1 Frontend
- React + Vite (estrutura em `src/`)
- Existência de: `src/components/*`, `src/contexts/*` e `src/services/api.ts` com contratos de API.
- Há intenção de modularizar por domínio em `src/modules/*` (já existem módulos como `dashboard` e `clients`).

### 2.2 Backend (principal, legado ativo)
- Express com rotas e controllers em:
  - `src/server.ts`
  - `src/routes/*.ts`
  - `src/middlewares/*`
  - `src/controllers/*` e `src/services/*` (para algumas áreas)
- Prefixo de API: `/api/v1`

### 2.3 Backend (arquitetura paralela existente)
- `apps/api` com NestJS + Prisma.
- A FASE 1 não altera essa decisão, mas a existência será tratada como “risco/pendência” para FASE 2, pois o task proíbe paralelismo não controlado.

## 3) Inventário de APIs consumidas (pontos confirmados)

### 3.1 Contratos no frontend
- `src/services/api.ts` contém o cliente HTTP e um objeto `api` com métodos.
- A camada de consumo do frontend existe (principalmente em `api.platform.*`), indicando consumo de múltiplos endpoints de SaaS Enterprise.

### 3.2 Exemplo relevante: endpoints “platform” principais
- O backend Express monta:
  - `app.use('/api/v1/platform', platformRoutes)` em `src/server.ts`
- `src/routes/platform.routes.ts` contém implementação de endpoints enterprise por domínio, incluindo (entre outros):
  - Organizações / Membership / Convites / Tenant Access
  - Clientes (list, client 360, customer health)
  - Produtos (catalog, modules, backlog, releases)
  - Planejamento/Qualidade/QA e Sprints
  - Suporte (tickets, interações, escalonamento, dev-fire)
  - Documentos e governança documental
  - Agenda (appointments)
  - Horas (time-logs + insights)
  - Customer Success (health score, churn risk e actions)
  - Financeiro operacional (contratos, invoices, cobranças, approvals, forecast)
  - Qualidade/governança (quality audits/nonconformities/actions)
  - Corporate University

## 4) Segurança — auditoria de “superfícies” críticas

### 4.1 JWT e tenant
- `src/middlewares/requireAuth.ts`
  - valida `Authorization: Bearer <token>`
  - injeta `req.organizationId` a partir do JWT
- Tenant permissioning ocorre dentro de `platform.routes.ts` usando:
  - `organization_memberships`
  - `ROLE_PERMISSIONS`
  - `requireTenantPermission(...)`

### 4.2 Public endpoints (risco de bypass)
- `requireAuth.ts` define `PUBLIC_PATHS` com padrões públicos por método e path.
- Ponto de atenção para FASE 1 (e checagem no relatório completo): garantir que endpoints sensíveis não sejam liberados via `startsWith` ou mismatch de normalização de path.

### 4.3 Rate limit
- `src/server.ts`
  - aplica `apiLimiter` global em `${API_PREFIX}`
  - aplica `loginLimiter` para `/auth/login` e fluxos de recuperação

### 4.4 Auditoria
- `platform.routes.ts` possui `auditPlatformEvent(...)` que insere em `audit_logs` com:
  - user_id, organization_id, action, resource, details, anterior/novo valores, severidade

## 5) Banco — cobertura e risco de performance

### 5.1 Multiempresa
- O código do platform routes assume multiempresa via `organization_id` nas queries.
- Endpoints usam `requireTenantPermission` e/ou `requireOrganizationAccess` para garantir isolamento lógico.

### 5.2 Gargalos prováveis (identificação preliminar)
Com base no código do `platform.routes.ts` (por leitura localizada), há endpoints com SQLs grandes e/ou agregações complexas.
Riscos típicos:
- queries com `json_agg`/`left join` e muitos campos
- ausência de paginação em listas (ou paginação limitada/ausente)
- possíveis N+1 (quando o código faz Promise.all com múltiplas queries por item — geralmente o que foi visto é agregação por joins e LATERAL, então o risco tende a ser por “query monstruosa”, não N+1 puro)
- falta de índices específicos para filtros comuns (ex.: `organization_id`, `status`, `created_at`, `priority`, chaves compostas)

## 6) Achados (provisórios) para o relatório final da FASE 1

> Observação: Esta lista é provisória até a auditoria completa (FASE 1 “finalização”), porém já identifica pontos críticos reais no código.

### 6.1 Segurança / Autorização
1. `requireAuth.ts` usa lista de rotas públicas com `startsWith`.
   - Pode haver risco se o path público for amplo demais e coincidir com endpoints sensíveis.

2. Em `platform.routes.ts`, muitas rotas usam `requireTenantPermission(..., 'documents:view', ...)` tanto para operações que deveriam ser “write” quanto “view”.
   - Observação: isso não é erro lógico necessariamente, mas é um risco de governança (RBAC mais granular é necessário na FASE 2).

3. Alguns endpoints de “actions mutáveis” dependem de permissões de view sem granularidade suficiente (ex.: documentos/upload/aprovação vs permissões). Isso será refinado na auditoria completa.

### 6.2 Arquitetura / Conflito de paralelo
- Existem duas arquiteturas backend ativas: Express legado e NestJS em `apps/api`.
- Regra absoluta do task proíbe “paralelas” na evolução. Portanto FASE 2 precisa de decisão controlada de consolidação/arquivamento.

### 6.3 Observabilidade / Consistência
- Há logging requestId e errorHandler no Express.
- Mas é necessário checar se o padrão de erro/resposta é uniforme em todos os endpoints (verificar utils de ApiResponse, status codes e códigos de erro).

### 6.4 Frontend / contratos e fallback
- `src/services/api.ts` contém fallback no dashboard metrics (`getDashboardMetrics`) em caso de erro.
- Isso mascara falhas reais e pode reduzir visibilidade de problemas (porém preserva UI). Esse é um achado típico para FASE 1.

## 7) Entregáveis da FASE 1 (conforme task)
- Relatório técnico ✅ (arquivo criado e em construção)
- Problemas encontrados ✅ (achados preliminares listados)
- Código removido ❌ (nesta fase não removeremos; regra absoluta e FASE 2)

## 8) Próximos passos imediatamente após esta auditoria (atualizados)

1. **Finalizar o inventário do frontend** (feito parcialmente): já foi confirmado que `src/services/api.ts` é amplamente consumido por UI de enterprise.
   - Exemplo de usos confirmados via busca por `api.platform.*`:
     - `src/modules/dashboard/hooks/useDashboardMetrics.ts` → `api.platform.getDashboardMetrics(organizationId)`
     - `src/modules/clients/hooks/useClients.ts` → `api.platform.getClients(organizationId)`
     - `src/components/training/CorporateUniversityPanel.tsx` → corporate university (learning paths, certifications, awards, skills)
     - `src/components/projects/*` → templates, bootstrap de template e workspace
     - `src/components/platform/SupportTicketQueue.tsx` → fila de suporte, interações, conhecimento
     - `src/components/platform/TimeLogsPanel.tsx` → time logs e insights
     - `src/components/platform/ProductPlanningPanel.tsx`, `ProductQualityPanel.tsx` → planning/QA/sprints
     - `src/components/platform/TemplateManager.tsx` → templates e metodologias
     - `src/components/platform/SupportEscalationPanel.tsx` → escalonamento
2. **Mapear endpoints reais do backend**: relacionar cada método `api.platform.*` com rotas efetivas em `src/routes/platform.routes.ts` para:
   - identificar endpoints implementados mas não consumidos
   - identificar endpoints consumidos mas ausentes/instáveis
3. **Classificar problemas por severidade** (critérios objetivos para o relatório “final da FASE 1”):
   - Crítico: risco de tenant leak, bypass de auth (PUBLIC_PATHS), validação fraca em rotas mutáveis.
   - Alto: RBAC inconsistente para mutações (write com permissão de view), ausência de auditoria em rotas mutáveis.
   - Médio: queries pesadas sem paginação (listas), falta de índices para filtros e ordenações.
   - Baixo: inconsistência de respostas/logs/fallbacks que reduz observabilidade.
4. Consolidar recomendações objetivas para a FASE 2 (sem tocar em refactor estrutural até fechar a “FASE 1 final”).

---

EOF


