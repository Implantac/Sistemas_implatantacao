# PROMPT — SHOS (Software House Operating System) — ENTERPRISE DEFINITIVO

**Missão**
Evoluir o projeto existente sem recriá-lo, transformando-o em uma plataforma SaaS Enterprise para gestão completa de uma Software House.

**Regra ABSOLUTA de escopo**
- Não recriar o projeto.
- Não remover funcionalidades úteis.
- Não criar arquiteturas paralelas.
- Não duplicar funcionalidades.
- Refatorar, organizar, melhorar e escalar de forma incremental.

---

## Objetivos (SaaS Enterprise — governança única)
Centralizar em uma única plataforma:
- Clientes
- Produtos
- Implantação
- Suporte
- Customer Success
- Desenvolvimento
- Agenda Operacional
- Indicadores Executivos
- IA Operacional

## Produtos gerenciados (exemplos)
- ERP USE SISTEMAS
- USE PDV
- USE CLOUD
- USE COMMERCE
- AGROTECH USE
- ERP + WMS
- CRM
- Novos produtos

---

## Fase 1 — AUDITORIA (sem mudanças estruturais)
Mapear:
- frontend
- backend
- banco
- APIs
- integrações
- segurança

Identificar:
- código morto
- componentes órfãos
- APIs sem uso
- duplicações
- gargalos
- riscos de segurança
- problemas de arquitetura

Entregáveis da fase 1:
- Relatório técnico
- Problemas encontrados
- Código removido (somente quando equivalência estiver validada)

---

## Fase 2 — REFAATORAÇÃO ARQUITETURAL (sem recriar)
Padronizar no projeto:
- controllers
- services
- repositories
- DTOs
- schemas
- responses
- logs
- tratamento de erros

**Diretriz**: sempre preservar contratos e rotas já consumidas pelo frontend.

---

## UX/UI ENTERPRISE (requisito obrigatório)
A navegação deve ser organizada por:
- **Sessões**: Implantação, Suporte, Desenvolvimento e Pós-vendas
- **Setores** internos: por domínio operacional

Características:
- Moderna, corporativa, responsiva
- Dark mode
- Alta produtividade

Referências de UX:
- Jira, HubSpot, Zendesk, Monday, ClickUp, Linear, Azure DevOps

---

## Módulo CLIENTES (visão 360)
- cadastro
- contratos
- filiais
- contatos
- produtos contratados
- chamados
- implantações
- treinamentos
- visitas
- reuniões
- histórico completo

Health Score:
- saudável
- atenção
- risco
- crítico

---

## Módulo PRODUTOS
- versões
- módulos
- documentação
- roadmap
- backlog
- releases
- FAQ
- vídeos

---

## Módulo IMPLANTAÇÃO
Fases:
- diagnóstico
- planejamento
- parametrização
- migração
- integrações
- treinamento
- homologação
- go-live
- pós go-live
- encerramento

Controle:
- consultores
- horas
- cronograma
- checklist
- riscos
- pendências
- reuniões
- documentos

---

## Módulo SUPORTE
Tipos:
- dúvida
- incidente
- erro
- parametrização
- integração
- treinamento

Status:
- novo
- triagem
- em atendimento
- aguardando cliente
- aguardando desenvolvimento
- resolvido
- fechado

Recursos:
- SLA
- escalonamento
- base de conhecimento
- auditoria
- histórico
- anexos

---

## Módulo DESENVOLVIMENTO (inspirado em ferramentas ágeis)
Solicitações:
- bug
- melhoria
- nova funcionalidade
- integração
- ajuste fiscal
- ajuste operacional

Backlog:
- story points
- prioridade
- criticidade
- complexidade
- esforço
- valor de negócio

Kanban:
- backlog
- refinamento
- pronto para sprint
- em desenvolvimento
- code review
- homologação
- pronto para deploy
- concluído

Sprint:
- velocity
- burnDown
- burnUp
- capacity
- horas planejadas
- horas executadas

Releases:
- versão
- changelog
- responsável
- itens entregues

Fluxo integrado:
Cliente -> Suporte -> Backlog -> Sprint -> Desenvolvimento -> Homologação -> Release -> Cliente

---

## Customer Success
- NPS
- Health Score
- churn risk
- upsell
- cross sell
- follow-up
- plano de ação

---

## Agenda Operacional
- visitas
- treinamentos
- reuniões
- follow-ups
- go-live

Visualizações:
- calendário
- timeline
- gantt

---

## Financeiro Operacional
- contratos
- licenças
- MRR
- ARR
- churn

---

## Dashboard Executivo
KPIs:
- clientes ativos
- novos clientes
- cancelamentos
- implantações em andamento
- implantações atrasadas
- SLA
- tempo médio de atendimento
- bugs
- velocity
- releases
- NPS
- churn risk

---

## IA Operacional
Capacidades:
- priorizar backlog
- detectar gargalos
- identificar clientes em risco
- prever atrasos
- distribuir chamados
- distribuir tarefas
- gerar relatórios
- gerar resumos executivos

IA Especialista ERP (estrutura de preparo):
- NF-e
- NFC-e
- CT-e
- MDF-e
- SPED
- Reforma Tributária
- Fiscal
- Contábil

---

## Banco de Dados Enterprise (base)
Tabelas enterprise (exemplo de cobertura):
- organizations
- users
- roles
- permissions
- customers
- customer_contacts
- contracts
- products
- product_versions
- product_modules
- implementations
- implementation_tasks
- tickets
- ticket_comments
- development_requests
- backlog_items
- sprints
- sprint_tasks
- releases
- visits
- trainings
- meetings
- customer_success
- audit_logs
- notifications

---

## Segurança
- JWT
- refresh token
- RBAC
- multiempresa (multi-tenant)
- auditoria
- logs estruturados
- LGPD
- rate limit

---

## Performance
- cache
- lazy loading
- TanStack Query
- otimização SQL
- índices
- paginação

---

## Entregáveis do programa (final)
1. Relatório técnico
2. Problemas encontrados
3. Código removido
4. Código reorganizado
5. Nova arquitetura (incremental, sem recriação)
6. Melhorias frontend
7. Melhorias backend
8. Melhorias banco
9. Melhorias segurança
10. Melhorias performance
11. Funcionalidades preservadas
12. Funcionalidades novas
13. Roadmap futuro

---

## Resultado Final
Transformar o projeto na principal plataforma operacional da USE SISTEMAS, centralizando clientes, produtos, implantação, suporte, customer success, desenvolvimento, backlog, sprint, releases, agenda e indicadores executivos em uma solução SaaS Enterprise moderna, escalável, preparada para IA e pronta para crescimento nacional.

