# ✅ Checklist de Configuração

Use esta lista para garantir que tudo está configurado corretamente.

## 📋 Antes de Começar

- [ ] Node.js 18+ instalado (`node --version`)
- [ ] npm instalado (`npm --version`)
- [ ] Conta no Supabase criada (https://supabase.com)
- [ ] Projeto clonado/baixado

## 🔧 Configuração Inicial

### 1. Instalação de Dependências
- [ ] Executou `npm install`
- [ ] Sem erros de instalação
- [ ] Pasta `node_modules` criada

### 2. Configuração do Supabase

#### 2.1 Criar Projeto
- [ ] Projeto criado no Supabase Dashboard
- [ ] Projeto totalmente provisionado (aguardar ~2min)
- [ ] Dashboard do projeto acessível

#### 2.2 Copiar Credenciais
- [ ] Project URL copiada (Settings → API)
- [ ] anon/public key copiada (Settings → API)
- [ ] Credenciais salvas em local seguro

#### 2.3 Configurar .env
- [ ] Arquivo `.env` existe na raiz
- [ ] `VITE_SUPABASE_URL` configurada
- [ ] `VITE_SUPABASE_ANON_KEY` configurada
- [ ] Sem placeholders (xxx ou placeholder)
- [ ] URL termina com `.supabase.co`
- [ ] Key começa com `eyJ...`

### 3. Banco de Dados

#### 3.1 Executar Migrações
- [ ] Abriu SQL Editor no Supabase
- [ ] Executou `20251013121204_create_base_schema.sql`
- [ ] Executou `20251013125347_seed_initial_data.sql`
- [ ] Executou `20251013133758_add_public_read_policies.sql`
- [ ] Todas migrações sem erros
- [ ] Tabelas criadas visíveis no Table Editor

#### 3.2 Verificar Tabelas
No Table Editor, confirme que existem:
- [ ] `companies`
- [ ] `users`
- [ ] `projects`
- [ ] `project_team`
- [ ] `tasks`
- [ ] `task_comments`
- [ ] `risks`
- [ ] `messages`
- [ ] `message_recipients`
- [ ] `message_mentions`
- [ ] `notifications`
- [ ] `training_modules`
- [ ] `training_progress`
- [ ] `feedbacks`
- [ ] `audit_logs`

### 4. Verificação Automática

#### 4.1 Script de Verificação
- [ ] Executou `npm run check-setup`
- [ ] Status: Conectado ✅
- [ ] Status: Tabelas criadas ✅
- [ ] Sem erros críticos

#### 4.2 Resolver Problemas (se houver)
- [ ] Seguiu instruções mostradas pelo script
- [ ] Re-executou `npm run check-setup`
- [ ] Todos checks passando

### 5. Popular Dados (Opcional)

- [ ] Executou `npm run seed`
- [ ] Dados de exemplo criados
- [ ] Sem erros no seed

## 🚀 Iniciar Aplicação

### 6. Desenvolvimento

- [ ] Executou `npm run dev`
- [ ] Servidor iniciou sem erros
- [ ] Acessou http://localhost:5173
- [ ] Interface carregou corretamente
- [ ] Console sem erros críticos
- [ ] Dados aparecem (se populou)

### 7. Funcionalidades Básicas

Teste rapidamente:
- [ ] Dashboard carrega
- [ ] Menu lateral funciona
- [ ] Pode navegar entre seções
- [ ] Formulários abrem
- [ ] Pode criar empresa (teste)
- [ ] Toast notifications funcionam
- [ ] Dark mode funciona (toggle)

## 🏗️ Build de Produção

### 8. Build

- [ ] Executou `npm run build`
- [ ] Build concluído sem erros
- [ ] Pasta `dist` criada
- [ ] Preview funciona (`npm run preview`)

## 📊 Métricas de Sucesso

Ao final, você deve ter:

```
✅ Conectado ao Supabase
✅ 15 tabelas criadas
✅ RLS policies ativas
✅ Dados iniciais (opcional)
✅ App rodando localmente
✅ Sem erros no console
```

## 🆘 Troubleshooting

Se algum check falhou:

### Problemas de Conexão
- Verifique credenciais no `.env`
- Confirme que projeto Supabase está ativo
- Teste conectividade: https://seu-projeto.supabase.co

### Problemas de Migrações
- Re-execute migrações na ordem
- Verifique se SQL está completo
- Check por erros no SQL Editor

### Problemas de Build
- Delete `node_modules` e `package-lock.json`
- Execute `npm install` novamente
- Tente `npm run build` novamente

### Problemas de Dados
- Execute `npm run seed`
- Ou crie dados manualmente pela UI

## 📚 Recursos Adicionais

- [Guia Rápido (5min)](./QUICK_START.md)
- [Setup Detalhado](./SUPABASE_SETUP.md)
- [Documentação API](./docs/API.md)
- [Guia de Deploy](./docs/DEPLOYMENT.md)

---

**Total de checks**: 60+
**Tempo estimado**: 10-15 minutos
**Dificuldade**: ⭐⭐ (Fácil)

Parabéns por completar o setup! 🎉
