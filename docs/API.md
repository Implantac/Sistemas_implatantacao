# Documentação da API

Esta documentação descreve as principais funções da camada de serviço da aplicação.

## 📋 Índice

- [Autenticação](#autenticação)
- [Empresas](#empresas)
- [Usuários](#usuários)
- [Projetos](#projetos)
- [Tarefas](#tarefas)
- [Riscos](#riscos)
- [Mensagens](#mensagens)
- [Notificações](#notificações)

## 🔐 Autenticação

### Login
```typescript
import { supabase } from './lib/supabase';

const { data, error } = await supabase.auth.signInWithPassword({
  email: 'usuario@example.com',
  password: 'senha123'
});
```

### Registro
```typescript
const { data, error } = await supabase.auth.signUp({
  email: 'usuario@example.com',
  password: 'senha123',
  options: {
    data: {
      name: 'Nome do Usuário'
    }
  }
});
```

### Logout
```typescript
const { error } = await supabase.auth.signOut();
```

### Obter Sessão Atual
```typescript
const { data: { session } } = await supabase.auth.getSession();
```

## 🏢 Empresas

### Listar Todas
```typescript
import { api } from './services/api';

const companies = await api.companies.getAll();
```

### Buscar por ID
```typescript
const company = await api.companies.getById('uuid');
```

### Criar
```typescript
const newCompany = await api.companies.create({
  name: 'Empresa LTDA',
  fantasyName: 'Empresa',
  cnpj: '00.000.000/0000-00',
  email: 'contato@empresa.com',
  phone: '(11) 9999-9999',
  address: {
    street: 'Rua X',
    city: 'São Paulo',
    state: 'SP',
    zipCode: '00000-000'
  },
  contractData: {
    startDate: '2024-01-01',
    endDate: '2024-12-31',
    value: 10000,
    status: 'active'
  }
});
```

### Atualizar
```typescript
const updated = await api.companies.update('uuid', {
  fantasyName: 'Novo Nome'
});
```

### Excluir
```typescript
await api.companies.delete('uuid');
```

## 👥 Usuários

### Listar Todos
```typescript
const users = await api.users.getAll();
```

### Buscar por ID
```typescript
const user = await api.users.getById('uuid');
```

### Buscar por Empresa
```typescript
const users = await api.users.getByCompany('company-uuid');
```

### Criar
```typescript
const newUser = await api.users.create({
  name: 'João Silva',
  email: 'joao@example.com',
  role: 'consultant',
  companyId: 'company-uuid',
  permissions: ['tasks.read', 'tasks.write'],
  isActive: true
});
```

### Atualizar
```typescript
const updated = await api.users.update('uuid', {
  isActive: false
});
```

## 📊 Projetos

### Listar Todos
```typescript
const projects = await api.projects.getAll();
```

### Buscar por ID
```typescript
const project = await api.projects.getById('uuid');
```

### Buscar por Empresa
```typescript
const projects = await api.projects.getByCompany('company-uuid');
```

### Criar
```typescript
const newProject = await api.projects.create({
  name: 'Projeto Alpha',
  description: 'Descrição do projeto',
  companyId: 'company-uuid',
  status: 'in_progress',
  progress: 0,
  startDate: '2024-01-01',
  endDate: '2024-12-31',
  budget: 50000,
  spent: 0,
  manager: userObject,
  team: [user1, user2],
  phases: []
});
```

### Atualizar
```typescript
const updated = await api.projects.update('uuid', {
  progress: 50,
  spent: 25000
});
```

## ✅ Tarefas

### Listar Todas
```typescript
const tasks = await api.tasks.getAll();
```

### Buscar por Projeto
```typescript
const tasks = await api.tasks.getByProject('project-uuid');
```

### Criar
```typescript
const newTask = await api.tasks.create({
  title: 'Implementar feature X',
  description: 'Descrição detalhada',
  status: 'todo',
  priority: 'high',
  assignee: userObject,
  reporter: userObject,
  dueDate: '2024-12-31',
  projectId: 'project-uuid',
  phaseId: 'phase-1',
  progress: 0,
  tags: ['backend', 'api'],
  attachments: [],
  estimatedHours: 8,
  actualHours: 0
});
```

### Atualizar
```typescript
const updated = await api.tasks.update('uuid', {
  status: 'in_progress',
  progress: 50
});
```

## ⚠️ Riscos

### Listar Todos
```typescript
const risks = await api.risks.getAll();
```

### Buscar por Projeto
```typescript
const risks = await api.risks.getByProject('project-uuid');
```

### Criar
```typescript
const newRisk = await api.risks.create({
  title: 'Risco de atraso',
  description: 'Possível atraso na entrega',
  level: 'high',
  status: 'identified',
  probability: 70,
  impact: 80,
  riskScore: 56,
  mitigation: 'Aumentar equipe',
  actionPlan: [
    { action: 'Contratar mais desenvolvedores', responsible: 'Manager', deadline: '2024-06-01' }
  ],
  owner: userObject,
  projectId: 'project-uuid',
  companyId: 'company-uuid'
});
```

## 💬 Mensagens

### Listar Todas
```typescript
const messages = await api.messages.getAll();
```

### Buscar por Empresa
```typescript
const messages = await api.messages.getByCompany('company-uuid');
```

### Criar
```typescript
const newMessage = await api.messages.create({
  content: 'Conteúdo da mensagem',
  sender: userObject,
  recipients: [user1, user2],
  type: 'message',
  projectId: 'project-uuid',
  companyId: 'company-uuid',
  attachments: [],
  mentions: [],
  isRead: false
});
```

## 🔔 Notificações

### Listar Todas
```typescript
const notifications = await api.notifications.getAll();
```

### Buscar por Usuário
```typescript
const notifications = await api.notifications.getByUser('user-uuid');
```

### Marcar como Lida
```typescript
await api.notifications.markAsRead('notification-uuid');
```

## 🔄 Realtime

### Subscrever a Mudanças
```typescript
const channel = supabase
  .channel('companies_changes')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'companies'
  }, (payload) => {
    console.log('Change received!', payload);
  })
  .subscribe();

// Cancelar subscrição
supabase.removeChannel(channel);
```

## 🛡️ Tratamento de Erros

Todas as funções da API podem lançar erros. Use try-catch:

```typescript
try {
  const company = await api.companies.getById('uuid');
} catch (error) {
  console.error('Erro ao buscar empresa:', error);
  // Tratar erro apropriadamente
}
```

## 📦 Cache

Use o sistema de cache para otimizar queries:

```typescript
import { withCache, cacheKeys } from './utils/cache';

const companies = await withCache(
  cacheKeys.companies(),
  () => api.companies.getAll(),
  5 * 60 * 1000 // 5 minutos
);
```

## 🎯 Helpers Úteis

### Retry Automático
```typescript
import { withRetry } from './utils/supabaseHelpers';

const data = await withRetry(
  () => api.companies.getAll(),
  3, // max retries
  1000 // delay em ms
);
```

### Batch Insert
```typescript
import { batchInsert } from './utils/supabaseHelpers';

await batchInsert('companies', companiesArray, 100);
```

### Safe Query
```typescript
import { safeQuery } from './utils/supabaseHelpers';

const data = await safeQuery(
  () => supabase.from('companies').select('*')
);
// Retorna null se houver erro, sem lançar exceção
```

## 📝 Notas

- Todas as operações requerem autenticação via Supabase Auth
- Row Level Security (RLS) está ativo em todas as tabelas
- As queries respeitam as permissões do usuário logado
- Use o cache para operações de leitura frequentes
- Implemente retry para operações críticas
