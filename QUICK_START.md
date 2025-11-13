# 🚀 Guia Rápido de Configuração

Este guia vai te ajudar a configurar o projeto em **menos de 5 minutos**!

## ✅ Pré-requisitos

- Node.js 18+ instalado
- Conta no Supabase (gratuita)

## 📝 Passo a Passo

### 1. Criar Projeto no Supabase (2 minutos)

1. Acesse https://supabase.com/dashboard
2. Clique em **"New Project"**
3. Preencha:
   - **Name**: `erp-multi-tenant` (ou nome de sua escolha)
   - **Database Password**: Crie uma senha forte
   - **Region**: Escolha a mais próxima de você
4. Clique em **"Create new project"**
5. ⏳ Aguarde ~2 minutos enquanto o projeto é criado

### 2. Copiar Credenciais (30 segundos)

1. No dashboard do seu projeto, vá em **Settings** → **API**
2. Encontre e copie:
   - **Project URL** (exemplo: `https://abc123.supabase.co`)
   - **anon/public key** (texto longo começando com `eyJ...`)

### 3. Configurar Variáveis de Ambiente (30 segundos)

1. Abra o arquivo `.env` na raiz do projeto
2. Substitua os valores placeholder:

```env
VITE_SUPABASE_URL=https://seu-projeto-aqui.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-aqui
```

💡 **Dica**: Cole as credenciais que você copiou no passo anterior

### 4. Executar Migrações SQL (1 minuto)

1. No dashboard do Supabase, vá em **SQL Editor**
2. Clique em **"New query"**
3. Execute os 3 arquivos SQL **na ordem**:

#### 4.1 Primeira migração
```sql
-- Cole o conteúdo de: supabase/migrations/20251013121204_create_base_schema.sql
```
Clique em **RUN** ▶️

#### 4.2 Segunda migração
```sql
-- Cole o conteúdo de: supabase/migrations/20251013125347_seed_initial_data.sql
```
Clique em **RUN** ▶️

#### 4.3 Terceira migração
```sql
-- Cole o conteúdo de: supabase/migrations/20251013133758_add_public_read_policies.sql
```
Clique em **RUN** ▶️

### 5. Verificar Configuração (30 segundos)

Execute o script de verificação:

```bash
npm run check-setup
```

Você deve ver:
```
✅ Tudo pronto! Você pode iniciar o servidor com: npm run dev
```

Se aparecer erros, siga as instruções mostradas.

### 6. Iniciar o Projeto (10 segundos)

```bash
npm run dev
```

Pronto! 🎉 Acesse http://localhost:5173

## 🎯 Próximos Passos

Agora que está tudo configurado:

1. **Criar primeira empresa**
   - Clique em "Empresas" no menu
   - Use o botão "+" para adicionar

2. **Adicionar usuários**
   - Vá em "Usuários"
   - Crie membros da equipe

3. **Criar projeto**
   - Acesse "Projetos"
   - Configure seu primeiro projeto

4. **Gerenciar tarefas**
   - Use o Kanban para organizar atividades

## 🆘 Problemas Comuns

### Erro: "relation does not exist"
**Solução**: Execute as migrações SQL (Passo 4)

### Erro: "Failed to fetch"
**Solução**: Verifique se as credenciais no `.env` estão corretas

### Erro: "Invalid API key"
**Solução**: Confirme que copiou a chave **anon/public** (não a service_role)

### Dados não aparecem
**Solução**: Execute `npm run seed` para popular dados de exemplo

## 📚 Mais Recursos

- **Documentação completa**: [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)
- **API Reference**: [docs/API.md](./docs/API.md)
- **Guia de Deploy**: [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)
- **Lista de Features**: [FEATURES.md](./FEATURES.md)

## 💡 Dicas Úteis

### Popular dados de exemplo
```bash
npm run seed
```

### Verificar status a qualquer momento
```bash
npm run check-setup
```

### Limpar e reconstruir
```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Ver logs detalhados
Abra o Console do navegador (F12) para ver detalhes de erros

---

**Tempo total estimado**: ~5 minutos ⏱️

**Dificuldade**: Fácil 🟢

Se tiver problemas, abra uma issue ou consulte a documentação completa!
