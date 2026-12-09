# Refatoração técnica completa (SaaS B2B) - Plano

## Objetivo (SHOS / Modo Deus Enterprise — definitivo)
Evoluir o projeto existente **sem recriá-lo**, preservando funcionalidades úteis e evitando arquiteturas paralelas duplicadas.

> Prompt canônico (para referência operacional e alinhamento de escopo):
> - `docs/SHOS_ENTERPRISE_PROMPT.md`

## Arquitetura canônica
- Backend: **NestJS** em `apps/api`.
- Express em `src/server.ts`: tratar como **legado temporário** até espelhar/cobrir endpoints no Nest.

## Governança do escopo (regras absolutas)
- Não recriar o projeto.
- Não remover funcionalidades úteis.
- Não criar arquiteturas paralelas.
- Não duplicar funcionalidades.
- Refatorar/organizar/melhorar/escala de forma incremental.

## Organização por domínio (Frontend)
- Estrutura de UI e navegação deve refletir a operação da Software House em sessões/setores:
  - **Implantação**
  - **Suporte**
  - **Desenvolvimento**
  - **Pós-vendas** (Customer Success)

## Estratégia incremental
1. Inventário de rotas usadas pelo frontend.
2. Consolidar auth/tenant/rbac no Nest.
3. Migrar endpoints do Express para Nest (compatibilidade de contratos).
4. Corrigir migrations e garantir o modelo de dados completo.
5. Modularizar frontend: substituir DataContext gigante por hooks + TanStack Query.
6. Limpeza guiada: remover/neutralizar redundâncias apenas quando o equivalente estiver validado.

## Priorização (ordem sugerida)
- Auth + tenant
- Dashboard metrics
- Clientes
- Implantações (projetos + fases + checklist + treinamentos + visitas + documentos + riscos)
- Suporte (chamados + fila + SLA + interações)
- Pós-venda (health, follow-up, NPS)
- Relatórios + Auditoria + Configurações

## Notas de execução local (ports)
Durante `npm run dev:full`, o sistema usa **Frontend 5175** e **Backend 3001**. Se houver erro `EADDRINUSE`, interrompa instâncias antigas que estejam ocupando as portas antes de iniciar novamente (ex.: `netstat -ano | findstr :3001` + `taskkill /PID <PID> /F`).





