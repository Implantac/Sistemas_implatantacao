# Arquitetura ERP SaaS v2.0

## Visao Geral

Sistema ERP multi-tenant refatorado com arquitetura profissional em camadas, pronto para producao.

## Backend

### Stack
- Node.js 18+ + Express 5 + TypeScript
- PostgreSQL 12+ (driver pg)
- Pino (logging estruturado)
- Zod (validacao)
- JWT (autenticacao)
- bcrypt (hash de senhas)

### Camadas

```
Request → Route → Middleware (auth/validate/rateLimit)
                → Controller (req/res apenas)
                → Service (regra de negocio)
                → Repository (acesso ao banco)
                → PostgreSQL
```

### Multi-Tenant
- Todas as queries INJETAM `organization_id` automaticamente via `BaseRepository`
- JWT contem `userId` + `organizationId`
- Middleware `requireAuth` bloqueia requisicoes sem `organizationId`

### Padrao de API
```json
// Sucesso
{ "success": true, "data": {}, "meta": {} }

// Erro
{ "success": false, "message": "...", "code": "..." }
```

### Rotas
| Rota | Descricao |
|------|-----------|
| POST /api/auth/login | Login com rate limiting |
| POST /api/auth/register | Registro |
| POST /api/auth/forgot-password | Recuperacao de senha |
| POST /api/auth/reset-password | Reset de senha |
| GET /api/auth/me | Perfil do usuario |
| GET /api/companies | Empresas (paginado) |
| GET /api/users | Usuarios (paginado) |
| GET /api/projects | Projetos (paginado) |
| GET /api/tasks | Tarefas (paginado) |
| GET /api/risks | Riscos (paginado) |
| GET /api/visits | Visitas (paginado) |
| GET /api/messages | Mensagens (paginado) |
| GET /api/notifications | Notificacoes (paginado) |
| GET /api/training-modules | Treinamentos (paginado) |
| GET /api/feedback | Feedbacks (paginado) |
| GET /api/health | Health check |
| GET /api/cnpj/:cnpj | Consulta CNPJ proxy |

### Seguranca
- Helmet.js (headers HTTP)
- CORS restrito
- Rate limiting (100 req/min API, 6 tentativas/15min login)
- Validacao server-side com Zod
- SQL injection protegido (queries parametrizadas)

## Frontend

### Stack
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS
- TanStack React Query (ready)

### API Client
- `api/client.ts` - Fetch padronizado com retry, validacao JSON, intercept 401
- `api.ts` - Cliente legado adaptado (desempacota {success,data} automaticamente)
- `ApiContext.tsx` - Provider do novo client

### Hooks Novos
- `useApiQuery` - Query com loading/error/refetch
- `useApiMutation` - Mutation com loading/error/reset
- `useApiClient` - Acesso direto ao client

## Estrutura de Pastas

```
src/
  config/         -> logger, database
  types/          -> tipos TypeScript
  utils/          -> ApiResponse, asyncHandler
  middleware/     -> auth, error, validation, rate limit
  repositories/   -> BaseRepository + domain repos
  services/       -> domain services
  controllers/    -> domain controllers
  routes/         -> domain routes
  api/            -> client.ts, index.ts
  contexts/       -> ApiContext.tsx
  hooks/          -> useApiQuery, useApiMutation
  server.ts       -> composicao do app Express
```

## Executar

```bash
# Banco (Docker)
npm run db:up

# Backend
npm run dev:backend

# Frontend
npm run dev

# Testes
npm run test:run

# TypeScript
npx tsc --noEmit --project tsconfig.app.json
```

## Health Check
```bash
curl http://localhost:3001/api/health
```

