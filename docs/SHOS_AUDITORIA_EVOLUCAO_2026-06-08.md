# SHOS - Auditoria e Evolucao Enterprise

Data: 2026-06-08

## Missao desta rodada

Evoluir o projeto existente como Software House Operating System, sem recriar a aplicacao, sem criar arquitetura paralela e preservando os modulos uteis ja implementados.

## Auditoria tecnica

### Frontend

- A aplicacao principal usa React, Vite, TypeScript, Tailwind e TanStack Query.
- O roteamento operacional fica centralizado em `src/App.tsx`, controlado por `SectionId` em `src/components/layout/menu.config.ts`.
- A navegacao ja possui grupos para implantacao, suporte, desenvolvimento e pos-vendas, mas a secao `development` estava declarada no menu sem estar montada no `sectionComponentMap`.
- Existem telas SaaS maduras em `src/components/platform`, incluindo clientes 360, produtos, suporte, desenvolvimento, agenda, documentos, portal, governanca, NOC, playbooks, automacoes, qualidade e indicadores executivos.
- O projeto ainda mistura parte da arquitetura antiga em `src/components/*` com a nova direcao `src/modules/*`. A migracao deve continuar por dominio, sem mover tudo de uma vez.

### Backend

- O backend ativo do produto e Express em `src/server.ts` com rotas por dominio em `src/routes`.
- As rotas SaaS foram consolidadas em `src/routes/platform.routes.ts`, com acesso multiempresa via `organization_memberships`.
- O backend NestJS em `apps/api` ainda existe como arquitetura paralela, mas nao faz parte dos scripts oficiais validados nesta rodada.
- Existem utilitarios consolidados para respostas, async handler, middlewares, JWT, rate limit, auditoria e banco.

### Banco

- As migrations em `migrations/` ja cobrem grande parte do modelo enterprise:
  - organizacoes e membros
  - clientes
  - produtos e modulos
  - chamados e interacoes
  - customer success
  - backlog, releases, sprints e roadmap
  - qualidade
  - contratos, billing, cobranca, forecast, rentabilidade e aprovacao financeira
  - NOC, playbooks e automacao operacional
- Tambem existem migrations em `supabase/migrations/`, o que mantem duas fontes de schema a consolidar.

### Seguranca

- O projeto ja possui JWT, RBAC por tenant, `TenantAccessGate`, `requireAuth`, rate limit e logs/auditoria.
- Risco pendente: garantir cobertura de auditoria para todas as rotas mutaveis de plataforma e revisar segredos de producao.

### Performance

- Frontend usa lazy loading por tela.
- API ja usa consultas SQL diretas e indices em dominios principais.
- Pendencias: paginacao padrao nos endpoints de alto volume, cache seletivo e revisao de queries grandes em `platform.routes.ts`.

## Problemas encontrados

- `src/App.tsx` nao montava a secao `development`, embora ela ja existisse no menu e em `DevelopmentWorkspace.tsx`.
- `DevelopmentWorkspace.tsx` tinha texto com `->` dentro de JSX, causando erro de parser TypeScript.
- A tipagem local de icones no Kanban da Central Dev era mais restritiva que `lucide-react`, causando incompatibilidade no build.
- O menu tratava pos-vendas de forma menos explicita que o modelo SHOS; Customer Success e Financeiro Operacional nao estavam claros para o usuario final.
- O projeto nao possui `.git` nesta pasta, entao nao foi possivel gerar diff via Git.

## Codigo reorganizado ou corrigido

- `src/App.tsx`
  - A Central de Desenvolvimento foi conectada ao roteamento principal.
  - A tela `DevelopmentWorkspace` agora e carregada por lazy loading.
  - Acesso protegido por `TenantAccessGate` usando permissao `products:view`, alinhado ao modelo atual de produto/backlog/release.

- `src/components/layout/menu.config.ts`
  - O grupo `Pos-vendas` foi reposicionado como `Customer Success`.
  - Foram adicionados atalhos para Health Score / Clientes 360, Portal do Cliente, NPS e Feedback, Treinamentos e Follow-ups.
  - `Custos` foi renomeado para `Financeiro Operacional`, reaproveitando a tela existente com contratos, billing, cobranca, forecast, rentabilidade e aprovacao financeira.

- `src/components/platform/DevelopmentWorkspace.tsx`
  - Corrigido texto de fluxo integrado no JSX.
  - Tipagem de icones ajustada para `LucideIcon`.

## Codigo removido

- Nenhum codigo foi removido nesta rodada.
- A decisao foi preservar funcionalidades e corrigir lacunas de integracao antes de qualquer limpeza estrutural.

## Funcionalidades preservadas

- Login, autenticacao, tenant access, dashboard, clientes, produtos, suporte, implantacao, portal, visitas, treinamentos, documentos, custos, relatorios, usuarios, auditoria, automacoes e indicadores.

## Funcionalidades novas ou ativadas

- Central de Desenvolvimento ativada no fluxo principal:
  - backlog
  - Kanban por status
  - bugs criticos
  - sprint/planning
  - qualidade
  - Dev Fire
  - releases
  - fluxo Cliente > Suporte > Backlog > Sprint > Desenvolvimento > QA > Homologacao > Release > Cliente

- Navegacao SHOS mais clara:
  - Implantacao
  - Suporte
  - Desenvolvimento
  - Customer Success
  - Financeiro Operacional
  - Ferramentas de IA/automacao/performance

## Melhorias frontend

- Corrigida rota visual que impedia acesso a um modulo enterprise ja implementado.
- Menu ficou mais aderente a uma plataforma operacional de Software House.
- Mantido lazy loading para evitar aumento desnecessario do bundle inicial.

## Melhorias backend

- Nenhuma rota backend foi alterada nesta rodada, porque as APIs necessarias para Desenvolvimento, Produtos e Financeiro ja existem.
- Backend ativo foi validado com TypeScript.

## Melhorias banco

- Nenhuma migration nova foi criada, porque as tabelas necessarias ja existem.
- Evitou-se duplicar entidades como backlog, sprint, release, contratos e customer success.

## Melhorias seguranca

- A nova tela respeita `TenantAccessGate`, mantendo o padrao de controle por permissao do tenant.
- Nenhuma rota publica foi aberta.

## Melhorias performance

- A Central Dev foi integrada por import lazy, preservando carregamento sob demanda.
- Build confirmou chunk dedicado para `DevelopmentWorkspace`.

## Validacoes executadas

- `npx tsc --noEmit -p tsconfig.app.json`: passou.
- `npx tsc --noEmit -p tsconfig.node.json`: passou.
- `npm run build`: passou.

## Evolucao adicional da rodada

Depois da ativacao da Central Dev, foram revisados fluxos que ainda estavam pela metade no backend operacional:

- Criada a migration `migrations/035_shos_workflow_completion.cjs` para alinhar o schema ativo com os fluxos reais:
  - `tasks.task_order`
  - governanca e aprovacao de documentos
  - aprovacao de fases pelo cliente
  - vinculo de treinamentos a fases
  - indices para tarefas, documentos e aprovacoes do portal
- `npm run pg:migrate` aplicado com sucesso no banco local.
- Rotas de workspace de projeto passaram a retornar snapshot completo depois de mutacoes:
  - criar tarefa
  - criar checklist
  - criar treinamento
  - criar fase
  - comentar projeto
  - atualizar treinamento
  - atualizar/promover/remover fase
  - atualizar/remover checklist
  - atualizar tarefa de execucao
- `POST /api/v1/platform/projects/:id/bootstrap-template` deixou de retornar vazio e agora materializa fases, tarefas e checklists a partir de `template_phase_tasks`.
- Portal do cliente deixou de responder com objetos artificiais em pontos criticos:
  - upload de documento grava em `documents`
  - aprovacao de fase atualiza `project_phases`
  - aprovacao de documento atualiza `documents`
  - conclusao de checklist e confirmacao de agenda devolvem o snapshot do portal atualizado
- Leituras do portal passaram a expor status reais de aprovacao de documentos e fases.

## Validacoes adicionais

- `npm run pg:migrate`: passou.
- `npx tsc --noEmit -p tsconfig.node.json`: passou apos as rotas novas.
- `npm run build`: passou.
- `GET http://127.0.0.1:3001/api/v1/health`: passou com `healthy`.

## Roadmap futuro

1. Consolidar oficialmente `src/server.ts` como backend ativo ou migrar tudo para NestJS, removendo a arquitetura paralela apenas depois de equivalencia validada.
2. Migrar gradualmente dominios para `src/modules/*`:
   - `clientes`
   - `produtos`
   - `implantacao`
   - `suporte`
   - `customer-success`
   - `desenvolvimento`
   - `agenda`
   - `financeiro`
   - `relatorios`
3. Padronizar DTOs, schemas Zod, services e repositories para as rotas de plataforma.
4. Consolidar `migrations/` e `supabase/migrations/` em uma estrategia unica.
5. Adicionar paginacao, filtros e indices revisados em chamados, backlog, auditoria, documentos e contratos.
6. Completar IA Operacional com recomendacoes persistidas para:
   - priorizacao de backlog
   - risco de churn
   - atraso de implantacao
   - escalonamento de chamados
   - resumos executivos
7. Expandir IA especialista ERP com base fiscal:
   - NF-e
   - NFC-e
   - CT-e
   - MDF-e
   - SPED
   - Reforma Tributaria
   - Fiscal e contabil
8. Ampliar testes de integracao de `platform.routes.ts` para produtos, suporte, desenvolvimento, customer success e financeiro.
