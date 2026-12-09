# Relatório Técnico — Fase 0 (Auditoria) v1

## Escopo
Transformar o projeto existente em uma plataforma SaaS Enterprise para gestão completa (SHOS), **sem recriar** nem duplicar funcionalidades.

Esta auditoria v1 foca em:
- Mapeamento do que o frontend consome
- Mapeamento do que backend/legado implementa
- Identificação inicial de gaps e pontos de risco

---

## 1) O que o Frontend consome (evidência)

### 1.1 DataContext (monólito de chamadas)
- Arquivo: `src/contexts/DataContext.tsx`
- O frontend carrega múltiplos domínios com `Promise.all`, incluindo:
  - companies, users, projects, tasks, risks
  - messages, trainingModules, feedbacks, auditLogs
  - visits (+ attachments)
  - notifications
- Existe *auth gate* baseado em token no `localStorage`.

### 1.2 Client API legado (com mapeamentos)
- Arquivo: `src/services/api.ts`
- Concentra:
  - autenticação (`/auth/login`, `/auth/me`, reset password)
  - CRUD legacy (`/api/companies`, `/api/projects`, etc.)
  - endpoints “platform” multi-tenant (`/api/platform/...`)
- Também faz *mapeamento/serialização* (ex.: normalização de status/prioridade de tarefas; mapeamento de visits/trainings).

### 1.3 Hooks já introduzidos por domínio (parcial)
- `src/modules/dashboard/hooks/useDashboardMetrics.ts`
  - usa `api.platform.getDashboardMetrics(organizationId)` via `useApiQuery`
- `src/modules/clients/hooks/useClients.ts`
  - usa `api.platform.getClients(organizationId)` via `useApiQuery`

**Conclusão v1:** o frontend já começou uma transição para hooks por domínio, mas ainda mantém `DataContext` como fonte principal de dados para várias telas.

---

## 2) O que o Backend implementa (evidência)

### 2.1 Express legado (rotas e middleware)
- Arquivo: `src/server.ts`
- Prefixo: `API_PREFIX = '/api/v1'`
- Middlewares relevantes:
  - `helmet()`
  - `cors(...)` com allowlist por padrões de origin (localhost/127.0.0.1/IPv6)
  - `apiLimiter` e `loginLimiter`
  - `requireAuth` aplicado globalmente após rotas públicas
- Rotas (principais):
  - Public:
    - `GET /api/v1/cnpj/:cnpj` (proxy BrasilAPI/ReceitaWS)
  - Protegidas:
    - `/auth` (login/me/logout, etc. via `authRoutes`)
    - `/companies`, `/users`, `/projects`, `/tasks`, `/risks`, `/visits`, `/messages`, `/notifications`, `/training-modules`, `/feedback`, `/health`, `/radar`, `/micro-automation`
    - `GET /api/v1/dashboard` (custom SQL com `requireAuth` e `organizationId`)
    - `/api/v1/platform` (via `platformRoutes`)

### 2.2 NestJS (exemplo de controller compatível)
- Arquivo: `apps/api/src/presentation/controllers/auth.controller.ts`
- Evidência:
  - `POST /auth/login` delega ao `LoginUseCase`
  - `GET /auth/me` com `JwtAuthGuard` e retorna `{ data: user }` (compatível com o frontend)

**Conclusão v1:** existem dois “universos” de implementação (Express legado e NestJS). O projeto já mostra intenção de migração incremental, mas ainda é necessário mapear completude e compatibilidade de contratos.

---

## 3) Matriz “Consumido vs Implementado” (parcial v1)

### 3.1 Certo / confirmado por evidência local
- Login e recuperação de sessão:
  - Frontend usa `/auth/login` e `/auth/me`
  - Nest controller implementa ambos
- Dashboard:
  - Frontend tem caminho legacy (`api.getDashboardMetrics` e hooks por domínio)
  - Express implementa `GET /api/v1/dashboard`
  - Existe também endpoint multi-tenant: `api.platform.getDashboardMetrics(organizationId)` (pendente confirmação via `platformRoutes`)

### 3.2 Pendências de confirmação
- Todos os endpoints “platform” consumidos em `src/services/api.ts` precisam ser cruzados com as rotas reais em `src/routes/platform.routes.ts` e/ou Nest controllers (caso já existam equivalentes).
- CRUD de tickets, agenda operacional, customer success, financeiro, IA operacional: **provável existência** via `/api/platform/...`, porém ainda não validado por leitura das rotas.

---

## 4) Problemas e riscos iniciais (v1)

1) **DataContext como monólito**
- Risco: escalabilidade e performance (carrega domínios desnecessários para telas específicas).
- Efeito: aumenta latência, aumenta carga no backend e dificulta paginação/cache.

2) **Possível divergência de contratos entre Express legado e Nest**
- Risco: endpoints duplicados com diferenças pequenas (ex.: resposta `{data}` vs payload direto; status codes; campos camelCase vs snake_case).
- Contramedida: padronizar adapters e contratos de resposta.

3) **Multi-tenant e organizationId**
- Express exige `organizationId` em `GET /api/v1/dashboard`.
- Pendência: garantir que todos os endpoints (principalmente `/api/v1/platform/*`) injetam `organization_id` de forma consistente e segura.

4) **Uploads e anexos**
- O frontend possui upload de anexos de visits e documentos (via `/api/platform/...`).
- Pendência: validar no backend:
  - authz (usuário só vê anexos da organização)
  - rate limiting
  - tamanho e tipo de arquivo

5) **Performance SQL (pontos conhecidos)**
- Express dashboard executa contagens e um select com `LIMIT 8`.
- Pendência: verificar índices em colunas `organization_id`, `status`, `end_date`, etc.

---

## 5) Próximas ações da Fase 0 (v1 -> v2)
- [x] Ler evidências centrais do frontend e do backend (DataContext, api client, Express server, Nest auth controller) para base inicial
- [ ] Ler `src/routes/platform.routes.ts` e listar todas as rotas (pendência para fechar a matriz platform)
- [ ] Ler controllers/handlers relacionados no backend Express (arquivos em `src/routes/*`) para cobrir legacy
- [ ] Extrair lista completa dos endpoints consumidos em `src/services/api.ts` (platform + legacy) com classificação
- [ ] Gerar matriz “consumido vs implementado” com status:
  - OK / Divergente / Falta / Duplicado / Não usado
- [ ] Consolidar em “Problemas encontrados (v2)” e “Lista de código morto (v2)”


---

## Entregável do v1
- Relatório técnico inicial gerado em `AUDITORIA_V1.md`
- Principais evidências: `DataContext.tsx`, `services/api.ts`, `server.ts`, `auth.controller.ts`, e hooks de dashboard/clients.

