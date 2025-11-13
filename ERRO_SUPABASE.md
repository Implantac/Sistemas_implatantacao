# ❌ ERRO: Supabase Não Configurado

## 🔴 Problema Identificado

O erro "Failed to fetch" ocorre porque **o Supabase ainda não foi configurado**.

### Evidências:

1. **URL Placeholder detectada**:
   ```
   VITE_SUPABASE_URL=https://iagczabiyrdsjkrxzxxx.supabase.co
   ```
   ☝️ Esta URL tem "xxx" e **NÃO EXISTE**

2. **Dados sendo enviados corretamente**:
   ```json
   {
     "name": "MARCELO DE OLIVEIRA SANTOS SOFTWARE LTDA",
     "fantasy_name": "USE SISTEMAS",
     "cnpj": "42.506.289/0001-65",
     "email": "contato@marcelodeoliveirasantossoftwareltda.com.br",
     "phone": "(43) 99552100",
     "address": {...},
     "contract_data": {...}
   }
   ```
   ✅ O código está funcionando!

3. **Erro de rede**:
   ```
   TypeError: Failed to fetch
   ```
   ☝️ Não consegue conectar ao Supabase

## ✅ SOLUÇÃO: Configurar Supabase (5 minutos)

### Opção 1: Guia Rápido (Recomendado)

```bash
cat QUICK_START.md
```

Siga o passo a passo de 5 minutos.

### Opção 2: Passo a Passo Aqui

#### 1️⃣ Criar Projeto no Supabase (2 minutos)

1. Acesse: https://supabase.com/dashboard
2. Clique em **"New Project"**
3. Preencha:
   - **Name**: `erp-multi-tenant` (ou qualquer nome)
   - **Database Password**: Crie uma senha forte
   - **Region**: Escolha a mais próxima (ex: South America)
4. Clique em **"Create new project"**
5. ⏳ Aguarde ~2 minutos (o projeto está sendo criado)

#### 2️⃣ Copiar Credenciais (30 segundos)

1. Quando o projeto estiver pronto, vá em **Settings** (⚙️)
2. Clique em **API** no menu lateral
3. Encontre estas informações:

   **Project URL**:
   ```
   https://abc123xyz.supabase.co
   ```

   **anon / public key**:
   ```
   eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBh...
   ```
   (Um texto longo começando com "eyJ")

#### 3️⃣ Atualizar .env (30 segundos)

Abra o arquivo `.env` na raiz do projeto e substitua:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO-AQUI.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-longa-aqui
```

**IMPORTANTE**:
- Cole a URL REAL (sem xxx)
- Cole a chave COMPLETA (toda a string eyJ...)

#### 4️⃣ Executar Migrações SQL (1 minuto)

1. No Supabase Dashboard, vá em **SQL Editor**
2. Clique em **"New query"**
3. Execute os 3 arquivos SQL **na ordem**:

**Primeira migração**:
```bash
# Copie todo o conteúdo deste arquivo:
supabase/migrations/20251013121204_create_base_schema.sql

# Cole no SQL Editor e clique em RUN
```

**Segunda migração**:
```bash
# Copie todo o conteúdo deste arquivo:
supabase/migrations/20251013125347_seed_initial_data.sql

# Cole no SQL Editor e clique em RUN
```

**Terceira migração**:
```bash
# Copie todo o conteúdo deste arquivo:
supabase/migrations/20251013133758_add_public_read_policies.sql

# Cole no SQL Editor e clique em RUN
```

#### 5️⃣ Reiniciar o Servidor (10 segundos)

```bash
# Pare o servidor (Ctrl+C)
# Inicie novamente
npm run dev
```

**IMPORTANTE**: O servidor precisa ser reiniciado para ler as novas variáveis do .env

#### 6️⃣ Testar

1. Acesse http://localhost:5173
2. Vá em "Empresas"
3. Clique em "+ Nova Empresa"
4. Preencha os campos
5. Clique em "Criar Empresa"
6. ✅ Deve funcionar!

## 🔍 Verificar Configuração

Execute este comando para validar:

```bash
npm run check-setup
```

Deve mostrar:
```
✅ Conectado ao Supabase
✅ Tabelas criadas
✅ Tudo pronto!
```

## ❓ Perguntas Frequentes

### Por que "Failed to fetch"?

O navegador não consegue acessar a URL `https://iagczabiyrdsjkrxzxxx.supabase.co` porque ela não existe. É um placeholder.

### O código da aplicação está errado?

**NÃO!** O código está perfeito. Os dados estão sendo formatados corretamente. O problema é apenas a configuração do Supabase.

### Preciso pagar pelo Supabase?

**NÃO!** O plano gratuito é suficiente para desenvolvimento e pequenas aplicações.

### Quanto tempo leva?

**~5 minutos** seguindo o guia passo a passo.

### Posso usar outro banco de dados?

Sim, mas o projeto foi feito para Supabase. Usar outro banco exigiria modificações significativas.

## 📚 Documentação Completa

- **Guia Rápido (5min)**: `QUICK_START.md`
- **Setup Detalhado**: `SUPABASE_SETUP.md`
- **Checklist Completo**: `SETUP_CHECKLIST.md`

## 🆘 Ainda Com Problemas?

Execute o diagnóstico:

```bash
npm run check-setup
```

E me mostre a saída. Isso ajudará a identificar o problema específico.

---

**TL;DR**: O Supabase não está configurado. Configure seguindo QUICK_START.md (5 minutos) e tudo funcionará! ✅
