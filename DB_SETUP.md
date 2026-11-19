# 🗄️ Guia de Configuração do Banco de Dados (PostgreSQL)

Este guia explica como configurar o PostgreSQL para o projeto. O fluxo recomendado agora usa uma instancia Docker dedicada ao proprio projeto, isolada de outros bancos locais.

## 📋 Pré-requisitos

- Node.js 18+ instalado
- PostgreSQL 12+ ou Docker instalado
- Acesso administrativo ao PostgreSQL

## 🚀 Fluxo Recomendado: Docker Local Dedicado

### 1. Subir o banco do projeto

```bash
npm run db:up
```

Isso sobe o container `implantacao_postgres_local` na porta `5440`.

### 2. Configurar o `.env`

```env
DB_HOST=localhost
DB_PORT=5440
DB_NAME=implantacao
DB_USER=implantacao
DB_PASSWORD=gere-uma-senha-forte-local
PORT=3001
NODE_ENV=development
```

### 3. Aplicar o bootstrap do schema

```bash
npm run db:bootstrap
```

Esse comando:

- cria o schema base
- aplica a estrutura multi-tenant usada pelo login e pela plataforma
- garante o usuario admin local padrao

### 4. Login local padrao

```text
Email: etcsuporte889@gmail.com
Senha: valor de `BOOTSTRAP_ADMIN_PASSWORD` ou a senha temporaria exibida pelo bootstrap
```

### 5. Comandos uteis

```bash
npm run db:logs
npm run db:down
npm run db:down:volumes
```

---

## 🚀 Opção 1: PostgreSQL Local (Windows, macOS, Linux)

### 1. Instalar PostgreSQL

**Windows:**
1. Acesse https://www.postgresql.org/download/windows/
2. Baixe o instalador
3. Execute e siga as instruções (mantenha a porta 5432)
4. Configure a senha do usuário `postgres` (recomenda-se: `postgres`)

**macOS (com Homebrew):**
```bash
brew install postgresql@15
brew services start postgresql@15
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### 2. Criar o Banco de Dados

```bash
# Conectar ao PostgreSQL
psql -U postgres

# Dentro do psql, executar:
CREATE DATABASE erp_system;
\q
```

### 3. Configurar Variáveis de Ambiente

Crie ou edite o arquivo `.env` na raiz do projeto:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=erp_system
DB_USER=postgres
DB_PASSWORD=postgres

# Server Configuration
PORT=3001

# Environment
NODE_ENV=development
```

### 4. Executar Migrações

```bash
npm run migrate
```

Você deve ver: `Executed 33 statements`

### 5. Popular Dados (Opcional)

```bash
npm run seed
```

---

## 🐳 Opção 2: PostgreSQL com Docker (Recomendado)

### 1. Instalar Docker

Acesse https://www.docker.com/products/docker-desktop e instale para seu sistema operacional.

### 2. Executar Container PostgreSQL

```bash
docker run --name postgres-erp \
  -e POSTGRES_DB=erp_system \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  -d postgres:15-alpine
```

### 3. Configurar .env

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=erp_system
DB_USER=postgres
DB_PASSWORD=postgres
```

### 4. Executar Migrações

```bash
npm run migrate
```

### 5. Verificar Conexão

```bash
npm run check-setup
```

---

## 🔍 Verificar Instalação

### Check Automático

```bash
npm run check-setup
```

Você deve ver:
```
✓ Node.js version: v18.x.x (ou superior)
✓ PostgreSQL connection: OK
✓ Database tables: OK
✓ Dependencies: OK
```

### Manual com psql

```bash
# Conectar ao banco
psql -h localhost -U postgres -d erp_system

# Ver tabelas criadas
\dt

# Sair
\q
```

---

## 📊 Estrutura do Banco

### Tabelas Principais

| Tabela | Descrição |
|--------|-----------|
| `companies` | Empresas cadastradas |
| `users` | Usuários do sistema |
| `projects` | Projetos da empresa |
| `tasks` | Tarefas e atividades |
| `risks` | Riscos identificados |
| `messages` | Mensagens internas |
| `notifications` | Notificações de usuários |
| `training_modules` | Módulos de treinamento |
| `training_progress` | Progresso do usuário em treinamentos |
| `feedbacks` | Feedback dos usuários |
| `audit_logs` | Log de todas as alterações |

---

## 🔧 Manutenção do Banco

### Backup

**Local:**
```bash
pg_dump -h localhost -U postgres -d erp_system > backup_$(date +%Y%m%d_%H%M%S).sql
```

**Docker:**
```bash
docker exec postgres-erp pg_dump -U postgres -d erp_system > backup_$(date +%Y%m%d_%H%M%S).sql
```

### Restaurar Backup

**Local:**
```bash
psql -h localhost -U postgres -d erp_system < backup_20250124_120000.sql
```

**Docker:**
```bash
docker exec -i postgres-erp psql -U postgres -d erp_system < backup_20250124_120000.sql
```

### Limpar Banco

```bash
# Conectar e executar
psql -h localhost -U postgres -d erp_system

# Dentro do psql:
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;

# Depois reexecute as migrações:
npm run migrate
```

---

## 🆘 Problemas Comuns

### Erro: "connect ECONNREFUSED 127.0.0.1:5432"

**Causa**: PostgreSQL não está em execução

**Solução:**
- Windows: Verifique se o serviço PostgreSQL está iniciado em Serviços
- macOS: `brew services start postgresql@15`
- Linux: `sudo systemctl start postgresql`
- Docker: `docker start postgres-erp`

### Erro: "FATAL: role 'postgres' does not exist"

**Causa**: Usuário não foi criado corretamente

**Solução:**
1. Reinstale PostgreSQL
2. Ou crie o usuário: `createuser -U postgres postgres`

### Erro: "ERROR: database 'erp_system' does not exist"

**Solução:**
```bash
psql -U postgres -c "CREATE DATABASE erp_system;"
npm run migrate
```

### Erro: "permission denied for schema public"

**Causa**: Permissões insuficientes

**Solução:**
```bash
psql -U postgres -d erp_system -c "GRANT ALL PRIVILEGES ON SCHEMA public TO postgres;"
```

### Conexão lenta ou timeout

**Solução:**
- Verifique se há muitos processos rodando
- Aumente `statement_timeout` em postgresql.conf
- Considere usar read replicas em produção

---

## 📈 Performance

### Verificar Índices

```bash
psql -U postgres -d erp_system

# Listar índices
\di

# Verificar uso de índices
SELECT schemaname, tablename, indexname FROM pg_indexes WHERE schemaname != 'pg_catalog';
```

### Criar Índices Importantes

```sql
-- Já criados na migração, mas você pode verificar:
CREATE INDEX IF NOT EXISTS idx_companies_cnpj ON companies(cnpj);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_projects_company ON projects(company_id);
```

---

## 🔐 Segurança em Produção

### 1. Alterar Senha Padrão

```bash
psql -U postgres

# Dentro do psql:
ALTER USER postgres WITH PASSWORD 'senha-forte-aqui';
```

### 2. Criar Usuário Dedicado

```sql
CREATE USER erp_app WITH PASSWORD 'senha-app-aqui';
GRANT CONNECT ON DATABASE erp_system TO erp_app;
GRANT USAGE ON SCHEMA public TO erp_app;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO erp_app;
```

### 3. Configurar SSL

Edite `postgresql.conf`:
```
ssl = on
ssl_cert_file = '/etc/ssl/certs/server.crt'
ssl_key_file = '/etc/ssl/private/server.key'
```

### 4. Restringir Acesso

No `pg_hba.conf`:
```
# Apenas localhost
host    erp_system    erp_app    127.0.0.1/32    md5
```

---

## 📚 Recursos Adicionais

- [PostgreSQL Docs](https://www.postgresql.org/docs/)
- [Docker PostgreSQL](https://hub.docker.com/_/postgres)
- [pgAdmin (GUI)](https://www.pgadmin.org/)
- [DBeaver (GUI)](https://dbeaver.io/)

---

**Desenvolvido com ❤️ usando PostgreSQL**
