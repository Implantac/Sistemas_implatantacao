# TODO - Refatoracao Completa ERP SaaS

## Fase 1: Infraestrutura Backend
- [x] 1.1 Renomear `src/middleware` → `src/middlewares` e atualizar todos os imports
- [x] 1.2 Reforcar `requireAuth.ts` - bloquear rigorosamente sem organizationId
- [x] 1.3 Corrigir `AuthService.ts` - remover fallback 'saas_company', garantir organizationId no token
- [x] 1.4 Garantir `errorHandler.ts` retorno padrao JSON em todos os cenarios
- [x] 1.5 Criar `validateQuery` em `validateRequest.ts` para paginacao
- [x] 1.6 Atualizar `server.ts` para novos imports e ordem correta de middlewares

## Fase 2: Camadas Backend (Controllers/Services/Repositories)
- [x] 2.1 Auditar todos os controllers - adicionar validateQuery nos list
- [x] 2.2 Auditar todos os services - organizationId obrigatorio e retorno paginado
- [x] 2.3 Auditar todos os repositories - WHERE organization_id = $1, sem SELECT *
- [x] 2.4 Reforcar BaseRepository - rejeitar organizationId vazio
- [x] 2.5 Padronizar routes - requireAuth/requireRole corretos

## Fase 3: Frontend - Fetch Padronizado
- [x] 3.1 Consolidar `api/client.ts` como unico client HTTP oficial
- [x] 3.2 Criar modulos de API por dominio (authApi, companyApi, projectApi, etc.)
- [x] 3.3 Reescrever `services/api.ts` como thin layer re-exportando novos modulos
- [x] 3.4 Atualizar hooks useApiQuery/useApiMutation com tipagens corretas

## Fase 4: Frontend - Estrutura
- [x] 4.1 Criar `src/pages/` e mover componentes de pagina
- [x] 4.2 Criar `src/layouts/` e mover layouts
- [x] 4.3 Criar `src/contexts/` com AuthContext
- [x] 4.4 Refatorar `App.tsx` com novos imports e providers

## Fase 5: Qualidade & Health Check
- [x] 5.1 Validar HealthController com DB + poolStatus
- [x] 5.2 Limpar referencias a Laravel
- [x] 5.3 Executar tsc --noEmit e npm run lint
- [x] 5.4 Testes manuais backend/frontend

## Fase 6: Correção Auth Expired Event
- [x] 6.1 Corrigir event name mismatch (`auth:expired` vs `app:auth-expired`)
- [x] 6.2 Garantir `signOut()` ao receber auth expired
- [x] 6.3 Redirecionar para login com mensagem de sessão expirada

## Fase 7: Padronização Final Controllers (validateQuery nos list)
- [x] 7.1 CompanyController - validateQuery(paginationQuerySchema)
- [x] 7.2 UserController - validateQuery(paginationQuerySchema)
- [x] 7.3 ProjectController - validateQuery(paginationQuerySchema)
- [x] 7.4 TaskController - validateQuery(paginationQuerySchema)
- [x] 7.5 VisitController - validateQuery(paginationQuerySchema)
- [x] 7.6 FeedbackController - validateQuery(paginationQuerySchema)
- [x] 7.7 MessageController - validateQuery(paginationQuerySchema)
- [x] 7.8 NotificationController - validateQuery(paginationQuerySchema)
- [x] 7.9 RiskController - validateQuery(paginationQuerySchema)
- [x] 7.10 TrainingModuleController - validateQuery(paginationQuerySchema)

---

**Status: REFATORAÇÃO COMPLETA** ✅
