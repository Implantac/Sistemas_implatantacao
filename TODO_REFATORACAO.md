# TODO - Refatoracao ERP SaaS

## Fase 1: Estrutura Base NestJS (apps/api/)
- [x] Criar package.json do workspace
- [ ] Instalar dependencias NestJS
- [ ] Criar tsconfig.json
- [ ] Criar estrutura de pastas Clean Architecture
- [ ] Criar main.ts (entrypoint NestJS)
- [ ] Criar AppModule

## Fase 2: Prisma + PostgreSQL
- [ ] Criar schema.prisma completo
- [ ] Configurar PrismaService
- [ ] Criar PrismaModule
- [ ] Migrar tabelas existentes

## Fase 3: Auth + Multi-tenant
- [ ] Criar entidades de dominio (User, Company, Organization)
- [ ] Criar repository interfaces
- [ ] Implementar Prisma repositories
- [ ] Criar Use Cases (Login, RefreshToken, ValidateSession)
- [ ] Criar JWT Strategy + Guards
- [ ] Criar TenantMiddleware
- [ ] Criar AuthController
- [ ] Criar AuthModule

## Fase 4: Modulo Financeiro
- [ ] Schema Prisma (Transaction, Category, Account)
- [ ] Domain entities (Transaction, Category)
- [ ] Repositories
- [ ] Use Cases (CRUD, Reports, CashFlow)
- [ ] Controllers + DTOs
- [ ] FinanceModule

## Fase 5: Modulo WMS Base
- [ ] Schema Prisma (Product, StockMovement, Warehouse)
- [ ] Domain entities
- [ ] Repositories
- [ ] Use Cases
- [ ] Controllers + DTOs
- [ ] WmsModule

## Fase 6: Frontend Refatorado
- [ ] Estrutura modular em src/modules/
- [ ] Services centralizados
- [ ] Dashboard Financeiro
- [ ] Lista de transacoes
- [ ] Graficos

## Fase 7: Docker + Deploy
- [ ] docker-compose.yml completo
- [ ] Dockerfile backend
- [ ] Dockerfile frontend
- [ ] .env.example

## Progresso Atual
- [x] Sistema Express atual funcionando (login + APIs)
- [x] Bugfix validateRequest.ts (Express 5 compatibilidade)
- [x] Bugfix api.ts (unwrap response wrapper)

