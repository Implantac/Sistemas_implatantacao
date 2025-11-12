# Configuração do Supabase

O projeto está configurado para usar Supabase como banco de dados, mas você precisa configurar suas credenciais.

## Passo 1: Obter Credenciais do Supabase

1. Acesse [Supabase Dashboard](https://supabase.com/dashboard)
2. Faça login ou crie uma conta
3. Clique em "New Project"
4. Preencha os dados:
   - **Name**: Nome do seu projeto (ex: "project-management")
   - **Database Password**: Crie uma senha forte
   - **Region**: Escolha a região mais próxima
5. Aguarde a criação do projeto (pode levar alguns minutos)

## Passo 2: Obter as Chaves de API

1. No seu projeto, vá em **Settings** (⚙️) no menu lateral
2. Clique em **API**
3. Você verá duas informações importantes:
   - **Project URL**: Ex: `https://xyzabcdef123.supabase.co`
   - **anon/public key**: Uma chave longa começando com `eyJ...`

## Passo 3: Configurar o Arquivo .env

1. Abra o arquivo `.env` na raiz do projeto
2. Substitua os valores:

```env
VITE_SUPABASE_URL=https://SEU_PROJETO_AQUI.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_ANON_AQUI
```

## Passo 4: Executar as Migrações

As migrações do banco de dados já estão criadas na pasta `supabase/migrations/`. Você tem duas opções:

### Opção A: Executar via Supabase Dashboard

1. No Supabase Dashboard, vá em **SQL Editor**
2. Clique em **New Query**
3. Copie e cole o conteúdo de cada arquivo de migração em ordem:
   - `20251013121204_create_base_schema.sql`
   - `20251013125347_seed_initial_data.sql`
   - `20251013133758_add_public_read_policies.sql`
4. Execute cada query clicando em **Run**

### Opção B: Usar Supabase CLI (recomendado)

```bash
# Instalar Supabase CLI
npm install -g supabase

# Fazer login
supabase login

# Linkar ao seu projeto
supabase link --project-ref SEU_PROJECT_REF

# Executar migrações
supabase db push
```

## Passo 5: Reiniciar o Servidor de Desenvolvimento

Após configurar o `.env`:

```bash
# Parar o servidor se estiver rodando (Ctrl+C)
# Reiniciar
npm run dev
```

## Verificando a Conexão

Após configurar, você deve ver:
- ✅ Login funcionando
- ✅ Dashboard carregando sem erros
- ✅ Dados sendo salvos e carregados

Se ainda houver erros de conexão, verifique:
1. As credenciais no `.env` estão corretas
2. O projeto Supabase está ativo no dashboard
3. As migrações foram executadas corretamente

## Estrutura do Banco de Dados

O schema inclui as seguintes tabelas principais:

- **companies**: Empresas cadastradas
- **users**: Usuários do sistema
- **projects**: Projetos
- **tasks**: Tarefas dos projetos
- **risks**: Riscos identificados
- **messages**: Mensagens e comunicações
- **notifications**: Notificações do sistema
- **feedbacks**: Feedbacks dos usuários
- **training_modules**: Módulos de treinamento
- **audit_logs**: Logs de auditoria

Todas as tabelas possuem Row Level Security (RLS) configurado para garantir a segurança dos dados.
