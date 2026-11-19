# TODO - Refatoracao NestJS + Prisma (Em Execucao)

## Etapa 1 — Estrutura Base NestJS (Fase 1)
- [x] Criar `apps/api/src/main.ts`
- [x] Criar `apps/api/src/app.module.ts`
- [x] Criar `apps/api/nest-cli.json`
- [x] Criar `apps/api/.env.example`
- [x] Criar estrutura de pastas: `domain/`, `application/`, `infra/`, `presentation/`

## Etapa 2 — Prisma + PostgreSQL (Fase 2)
- [x] Criar `apps/api/prisma/schema.prisma`
- [x] Criar `apps/api/src/infra/prisma/prisma.service.ts`
- [x] Criar `apps/api/src/infra/prisma/prisma.module.ts`
- [x] Criar `apps/api/src/infra/database/database.module.ts`

## Etapa 3 — Auth + Multi-tenant (Fase 3)
- [x] Criar entidade `User`
- [x] Criar interface `UserRepository`
- [x] Criar implementacao `PrismaUserRepository`
- [x] Criar `LoginUseCase`
- [x] Criar `AuthController`
- [x] Criar `JwtAuthGuard`
- [x] Criar `TenantGuard`
- [x] Criar `AuthModule`

## Validacao
- [x] `npm install` — 664 pacotes instalados
- [x] `npx prisma generate` — Cliente Prisma gerado
- [x] `npx tsc --noEmit` — 0 erros TypeScript
- [x] `npx nest build` — Build completo (pasta `dist/` criada)

## Proximos Passos Recomendados
1. Implementar controllers restantes (Company, Project, Task, etc.)
2. Criar Use Cases para cada dominio
3. Adicionar testes unitarios com Jest
4. Configurar Docker + docker-compose para o workspace NestJS

