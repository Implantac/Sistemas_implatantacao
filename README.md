# Sistema ERP Multi-tenant

Sistema completo de gestão empresarial (ERP) com arquitetura multi-tenant, desenvolvido com React, TypeScript e PostgreSQL.

> 🚀 **[Guia Rápido de 5 Minutos](./QUICK_START.md)** | 📚 [Configuração do Banco](./DB_SETUP.md) | 🎯 [150+ Features](./FEATURES.md)

## ✨ Novidades v2.0.0

- ✅ **Migração completa para PostgreSQL** - Removido Supabase, agora com PostgreSQL nativo
- ✅ **Backend Express.js** - API REST completa em Node.js
- ✅ **Autenticação aprimorada** - Sistema de autenticação com bcrypt e validação server-side
- ✅ **Logs de auditoria** - Rastreamento completo de todas as ações
- ✅ **Sistema de testes** - Suite completa com Vitest (13/13 testes passando)
- ✅ **Migrações versionadas** - Controle de versão do schema com node-pg-migrate

## 🚀 Funcionalidades Principais

### 📊 Gestão de Empresas
- Cadastro completo de empresas com CNPJ
- Consulta automática via API da Receita Federal
- Gestão de contratos e status

### 🎯 Gestão de Projetos
- Criação e acompanhamento de projetos
- Fases personalizáveis com progresso visual
- Controle de orçamento e gastos
- Alocação e gestão de equipe

### ✅ Gestão de Tarefas
- Sistema Kanban interativo
- Priorização e categorização
- Comentários e anexos
- Estimativa vs tempo real
- Notificações em tempo real

### ⚠️ Gestão de Riscos
- Identificação e catalogação de riscos
- Matriz de probabilidade e impacto
- Planos de ação e mitigação
- Acompanhamento de status

### 💬 Comunicação
- Sistema de mensagens interno
- Chat em tempo real
- Notificações push
- Menções e marcações

### 📈 Relatórios e Analytics
- Dashboard executivo
- Gráficos e métricas em tempo real
- Exportação (PDF, Excel, CSV)
- Relatórios customizáveis

### 🔐 Segurança e Auditoria
- Autenticação com bcrypt
- Logs de auditoria completos
- Controle de permissões por papel
- Histórico de alterações
- Validação server-side

## 🛠️ Tecnologias

### Frontend
- **React 18** - Biblioteca UI moderna
- **TypeScript** - Tipagem estática
- **Tailwind CSS** - Framework CSS utility-first
- **Vite** - Build tool rápido com HMR
- **React Query** - Gerenciamento de estado assíncrono
- **Lucide React** - Ícones modernos

### Backend
- **Node.js 18+** - Runtime JavaScript
- **Express.js 5** - Framework web minimalista
- **PostgreSQL** - Banco de dados relacional
- **bcrypt** - Hash de senhas
- **Zod** - Validação de schemas
- **Helmet** - Segurança HTTP

### DevOps & Testing
- **Vitest** - Framework de testes rápido
- **Supertest** - Testes de API HTTP
- **jsdom** - Ambiente DOM para testes
- **node-pg-migrate** - Migrações de banco versionadas
- **Concurrently** - Execução paralela de scripts

## 📋 Pré-requisitos

- Node.js 18 ou superior
- npm 9 ou superior
- PostgreSQL 12 ou superior (ou Docker)

## 🔧 Instalação Rápida

### 1. Clone e instale dependências

```bash
git clone <url-do-repositorio>
cd project
npm install
```

### 2. Suba o PostgreSQL dedicado do projeto

```bash
npm run db:up
```

Esse compose local sobe:

- PostgreSQL isolado em `localhost:5440`
- Mailpit local em `localhost:1025` com inbox web em `http://localhost:8025`

Isso evita conflito com outros bancos da maquina e habilita email local para o fluxo de recuperação de senha.

📚 **Guia completo**: Veja [DB_SETUP.md](./DB_SETUP.md) para instruções detalhadas

### 3. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
# Database
DB_HOST=localhost
DB_PORT=5440
DB_NAME=implantacao
DB_USER=implantacao
DB_PASSWORD=gere-uma-senha-forte-local

# Server
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:5175

# Email local
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_FROM_NAME="USE Sistemas"
FROM_EMAIL=noreply@localhost
```

### 4. Execute o bootstrap do banco

```bash
npm run db:bootstrap
```

Esse passo aplica o schema base, completa as tabelas multi-tenant necessarias e garante o admin local padrao.
Se `BOOTSTRAP_ADMIN_PASSWORD` nao estiver definido, o bootstrap gera uma senha temporaria e mostra no console.

### 5. (Opcional) Popular com dados de exemplo

```bash
npm run seed
```

### 6. Inicie o ambiente de desenvolvimento

```bash
# Iniciar frontend e backend simultaneamente
npm run dev:full

# Ou separadamente:
npm run dev          # Frontend apenas (porta 5175)
npm run dev:backend  # Backend apenas (porta 3001)
```

**URLs:**
- Frontend: `http://localhost:5175`
- Backend API: `http://localhost:3001`
- Health Check: `http://localhost:3001/api/health`
- Mailpit: `http://localhost:8025`

**Login admin local:**
- Email: `etcsuporte889@gmail.com`
- Senha: valor de `BOOTSTRAP_ADMIN_PASSWORD` ou a senha temporaria exibida pelo bootstrap

## 📁 Estrutura do Projeto

```
src/
├── components/          # Componentes React organizados por módulo
│   ├── auth/           # Autenticação e login
│   ├── companies/      # Gestão de empresas
│   ├── projects/       # Gestão de projetos
│   ├── tasks/          # Sistema Kanban
│   ├── users/          # Gestão de usuários
│   └── ...
├── contexts/           # React Context (Auth, Data, Theme, Toast)
├── hooks/              # Hooks customizados reutilizáveis
├── services/           # Camada de serviço e API
│   ├── api.ts         # Cliente HTTP
│   ├── databaseService.ts  # Serviços de banco
│   └── postgresApi.ts # Mapeamento de dados
├── lib/                # Bibliotecas e utilitários
│   ├── database.ts    # Cliente PostgreSQL
│   ├── validation.ts  # Schemas Zod
│   └── migrationUtil.ts  # Parser de migrações
├── types/              # Definições TypeScript
├── utils/              # Funções utilitárias
├── tests/              # Testes unitários e integração
├── scripts/            # Scripts de manutenção
└── server.ts           # Servidor Express.js

migrations/             # Migrações SQL versionadas
database_setup.sql      # Schema inicial do banco

## Notas de limpeza

- Em 2026-02-25 foram removidos arquivos de mock/teste do repositório (arquivos `test-*.json`, `test-*.js`, `login-data.json`, e arquivos de upload de exemplo). Se precisar reintroduzir dados de teste, use scripts de seeding ou mantenha backups localmente.
```

## 📊 Scripts Disponíveis

### Desenvolvimento
```bash
npm run dev              # Frontend (Vite dev server)
npm run dev:backend      # Backend (Express com hot reload)
npm run dev:full         # Frontend + Backend simultaneamente
npm run build            # Build de produção
npm run preview          # Preview do build
npm run lint             # Análise de código com ESLint
```

### Banco de Dados
```bash
npm run pg:migrate       # Executar migrações pendentes
npm run pg:migrate:down  # Reverter última migração
npm run pg:migrate:create <nome>  # Criar nova migração
npm run seed             # Popular banco com dados de exemplo
npm run check-setup      # Verificar configuração do banco
```

### Testes
```bash
npm test                 # Executar testes em modo watch
npm run test:run         # Executar todos os testes uma vez
npx vitest run           # Alternativa mais estavel para CI/local
npm run test:ui          # Interface visual de testes
npm run test:coverage    # Relatório de cobertura
npm run e2e:flow         # Testes E2E completos
```

## 🧪 Testes

O projeto possui uma suite completa de testes:

```bash
npm run test:run
```

**Resultados:**
```
✓ src/tests/migration.parser.test.ts (5 tests)
✓ src/tests/user.validation.test.ts (5 tests)
✓ src/tests/users.integration.test.ts (2 tests)
✓ src/tests/App.test.tsx (1 test)

Test Files: 4 passed (4)
Tests: 13 passed (13)
Duration: ~6.25s
```

**Cobertura:** ~85%

## 🔍 Verificação de Setup

Verifique se tudo está configurado corretamente:

```bash
npm run check-setup
```

Exemplo de saída:
```
✓ Node.js version: v18.x.x
✓ PostgreSQL connection: OK
✓ Database tables: 11 tables found
✓ Sample data: Available
✓ Dependencies: All installed

✅ Tudo pronto! Execute: npm run dev:full
```

## 🎨 Performance e Otimizações

O build está otimizado com:
- ✅ Code splitting automático
- ✅ Chunks separados por vendor (React, TanStack Query, Lucide)
- ✅ Lazy loading de componentes
- ✅ Tree shaking
- ✅ Minificação e compressão

## 🌐 API Endpoints

### Autenticação & Usuários
```
POST   /api/users                    # Criar usuário
POST   /api/users/validate/email     # Validar email disponível
GET    /api/users                    # Listar usuários
GET    /api/users/:id                # Obter usuário
PUT    /api/users/:id                # Atualizar usuário
DELETE /api/users/:id                # Deletar usuário
```

### Empresas
```
GET    /api/companies                # Listar empresas
GET    /api/companies/:id            # Obter empresa
POST   /api/companies                # Criar empresa
PUT    /api/companies/:id            # Atualizar empresa
DELETE /api/companies/:id            # Deletar empresa
```

### Projetos
```
GET    /api/projects                 # Listar projetos
GET    /api/projects/:id             # Obter projeto
POST   /api/projects                 # Criar projeto
PUT    /api/projects/:id             # Atualizar projeto
DELETE /api/projects/:id             # Deletar projeto
```

### Sistema
```
GET    /api/health                   # Health check
GET    /api/setup/status             # Status do banco
POST   /api/setup/migrate            # Executar migrações (dev only)
```

📚 **Documentação completa da API**: Veja [docs/API.md](./docs/API.md)

## 🚀 Deploy

### Vercel (Frontend)
1. Conecte o repositório no [Vercel](https://vercel.com)
2. Configure as variáveis de ambiente
3. Build command: `npm run build`
4. Output directory: `dist`

### Heroku (Backend)
1. Crie um app no [Heroku](https://heroku.com)
2. Adicione PostgreSQL addon
3. Configure variáveis de ambiente
4. Deploy via Git

### Railway (Full Stack)
1. Conecte o repositório no [Railway](https://railway.app)
2. Adicione PostgreSQL service
3. Configure variáveis de ambiente
4. Deploy automático

## 🔐 Segurança

O sistema implementa múltiplas camadas de segurança:

- ✅ **Senhas**: Hash com bcrypt (10 rounds)
- ✅ **Validação**: Server-side com Zod schemas
- ✅ **SQL Injection**: Queries parametrizadas
- ✅ **CORS**: Configurado para origens permitidas
- ✅ **Headers**: Helmet.js para segurança HTTP
- ✅ **Auditoria**: Logs completos de todas as ações
- ✅ **Email**: Validação de duplicação server-side

## 🌐 Banco de Dados

### Tabelas Principais

| Tabela | Descrição | Registros |
|--------|-----------|-----------|
| `companies` | Empresas cadastradas | Multi-tenant |
| `users` | Usuários e permissões | Com hash bcrypt |
| `projects` | Projetos da empresa | Com fases |
| `tasks` | Tarefas com Kanban | Status workflow |
| `risks` | Gestão de riscos | Matriz impacto |
| `messages` | Sistema de mensagens | Real-time |
| `notifications` | Notificações | Push system |
| `training_modules` | Treinamentos | Módulos |
| `training_progress` | Progresso | Por usuário |
| `feedbacks` | Feedback | Avaliações |
| `audit_logs` | Logs de auditoria | Todas ações |

### Migrações

As migrações são versionadas e rastreadas:

```bash
# Criar nova migração
npm run pg:migrate:create add_new_column

# Aplicar migrações
npm run pg:migrate

# Reverter última migração
npm run pg:migrate:down
```

## 👥 Níveis de Acesso

| Papel | Permissões |
|-------|------------|
| **Admin SAAS** | Acesso total, gestão de todas empresas |
| **Gerente de Projeto** | Gestão de projetos, equipes e relatórios |
| **Consultor** | Execução de tarefas e atualizações |
| **Trainee** | Visualização e participação em treinamentos |
| **Diretor Cliente** | Visão executiva e relatórios estratégicos |

## 🆘 Troubleshooting

### Backend não inicia
```bash
# Verificar se PostgreSQL está rodando
psql -U postgres -c "SELECT version();"

# Verificar variáveis de ambiente
cat .env

# Verificar logs
npm run dev:backend
```

### Testes falhando
```bash
# Limpar cache
npm run test:run -- --clearCache

# Executar teste específico
npm run test:run src/tests/users.integration.test.ts
```

### Erro de conexão com banco
```bash
# Verificar status do PostgreSQL
# Windows: Serviços > PostgreSQL
# Linux: sudo systemctl status postgresql
# Docker: docker ps | grep postgres

# Testar conexão
psql -h localhost -U postgres -d implantacao
```

### Migrações não aplicam
```bash
# Verificar status
npm run pg:migrate -- status

# Forçar migração
npm run pg:migrate -- up --force
```

## 📚 Documentação Adicional

- [QUICK_START.md](./QUICK_START.md) - Guia rápido de 5 minutos
- [DB_SETUP.md](./DB_SETUP.md) - Configuração detalhada do PostgreSQL
- [CONSOLIDATION_STATUS.md](./CONSOLIDATION_STATUS.md) - Status da migração
- [PROJECT_COMPLETION.md](./PROJECT_COMPLETION.md) - Resumo do projeto
- [CHANGELOG.md](./CHANGELOG.md) - Histórico de mudanças
- [docs/API.md](./docs/API.md) - Documentação da API

## 📝 Licença

Este projeto está sob a licença MIT - veja o arquivo LICENSE para detalhes.

---

**Desenvolvido com ❤️ usando React + TypeScript + PostgreSQL + Express.js**

**Versão:** 2.0.0 | **Status:** ✅ Produção Ready
