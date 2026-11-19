# Auditoria de Telas, Frontend, Backend e CRUD

Data da auditoria: 2026-02-13

## Legenda
- `OK`: implementado e integrado
- `PARCIAL`: implementado com limitacoes
- `PENDENTE`: nao implementado

## Resumo por tela (menu principal)

| Tela | Frontend | Backend/API | CRUD | Status |
|---|---|---|---|---|
| Dashboard | OK | OK | N/A (analitico) | PARCIAL |
| Projetos | OK | OK | Create/Read/Update/Delete | OK |
| Tarefas | OK | OK | Create/Read/Update/Delete | OK |
| Visitas (VisitBoard) | OK | OK | Create/Read/Update/Delete + anexos/comentarios/historico | OK |
| Comunicacao | OK | OK | Create/Read (mensagens) | PARCIAL |
| Riscos | OK | OK | Create/Read/Update/Delete | OK |
| Custos | OK | OK | Read (derivado de projetos) | PARCIAL |
| Relatorios | OK | OK | Generate/Preview (visitas) | PARCIAL |
| Empresas | OK | OK | Create/Read/Update/Delete | OK |
| Treinamentos | OK | OK | Create/Read/Update/Delete | OK |
| Auditoria | OK | OK | Read | PARCIAL |
| Feedback | OK | OK | Create/Read/Update/Delete | OK |
| Usuarios | OK | OK | Create/Read/Update/Delete | OK |
| Analytics | OK | OK | Read (derivado de dados) | PARCIAL |
| Configuracoes | OK | PARCIAL | Persistencia local (localStorage) | PARCIAL |

## Autenticacao

| Item | Status | Observacao |
|---|---|---|
| Login via API (`/api/auth/login`) | OK | Integrado no frontend |
| Sessao persistida (`authToken`/`authUser`) | OK | Restauracao com `/api/auth/me` |
| Logout via API (`/api/auth/logout`) | OK | Integrado |
| Cadastro no frontend | PENDENTE | Endpoint backend existe, UI nao integrada no fluxo principal |

## Pontos tecnicos confirmados

- Remocao de `mockData` nas telas principais do fluxo principal.
- DataContext usando API real para entidades de negocio.
- Endpoints de feedback/training/notifications com operacoes faltantes adicionadas.
- Endpoints de visitas ajustados para usar usuario autenticado via JWT nos pontos criticos (`createdBy`, `uploadedBy`, `generatedBy`).

## Pendencias relevantes

1. Persistencia de configuracoes de visita (`visitNotifications`) ainda em memoria no processo (nao em tabela dedicada).
2. Agendamento automatico de relatorios de visitas ainda simulado em `/api/visits/reports/schedule`.
3. Parte dos widgets avancados do dashboard usa dados simulados/estimados (nao CRUD, mas afeta fidelidade analitica).
4. Configuracoes de sistema salvas apenas no `localStorage` (sem endpoint/backend dedicado).

## Recomendacao de proxima fase

1. Criar tabela e CRUD para `visit_notification_settings`.
2. Implementar persistencia de relatorios agendados (tabela + worker scheduler real).
3. Criar endpoint de configuracoes globais e substituir `localStorage` por persistencia backend.
4. Revisar widgets de dashboard para reduzir dados sinteticos.
