# Sistema ERP Multi-tenant

Sistema completo de gestão empresarial (ERP) com arquitetura multi-tenant, desenvolvido com React, TypeScript e Supabase.

> 🚀 **[Guia Rápido de 5 Minutos](./QUICK_START.md)** | 📚 [Documentação Completa](./SUPABASE_SETUP.md) | 🎯 [150+ Features](./FEATURES.md)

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
- Row Level Security (RLS)
- Logs de auditoria completos
- Controle de permissões por papel
- Histórico de alterações

## 🛠️ Tecnologias

- **Frontend**: React 18 + TypeScript + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth + Realtime)
- **Ícones**: Lucide React
- **Datas**: date-fns
- **Build**: Vite com code splitting otimizado

## 📋 Pré-requisitos

- Node.js 18 ou superior
- npm ou yarn
- Conta no Supabase (gratuita)

## 🔧 Instalação Rápida

1. **Clone e instale**:
```bash
git clone <url-do-repositorio>
cd project
npm install
```

2. **Configure o Supabase** (5 minutos):
   - 🚀 **Iniciante?** Siga o [Guia Rápido](./QUICK_START.md)
   - 📚 **Avançado?** Leia [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)

3. **Verifique a configuração**:
```bash
npm run check-setup
```

4. **Inicie o desenvolvimento**:
```bash
npm run dev
```

O sistema estará disponível em `http://localhost:5173`

## 📁 Estrutura do Projeto

```
src/
├── components/       # Componentes React organizados por módulo
├── contexts/        # React Context (Auth, Data, Theme, Toast)
├── hooks/           # Hooks customizados reutilizáveis
├── services/        # Camada de serviço e API
├── types/           # Definições TypeScript
├── utils/           # Funções utilitárias
├── config/          # Arquivos de configuração
└── lib/             # Bibliotecas (cliente Supabase)

supabase/
└── migrations/      # SQL migrations versionadas
```

## 🎨 Performance e Otimizações

O build está otimizado com:
- ✅ Code splitting automático
- ✅ Chunks separados por vendor (React, Supabase, Lucide)
- ✅ Lazy loading de componentes
- ✅ Tree shaking
- ✅ Minificação e compressão

**Tamanhos de build**:
- React vendor: ~139KB
- Supabase: ~145KB
- Lucide icons: ~39KB
- App principal: ~664KB

## 📊 Scripts Disponíveis

### Desenvolvimento
```bash
npm run dev          # Inicia servidor de desenvolvimento
npm run build        # Build de produção
npm run preview      # Preview do build
npm run lint         # Verifica código com ESLint
```

### Configuração e Manutenção
```bash
npm run check-setup  # Verifica configuração do Supabase
npm run seed         # Popula banco com dados de exemplo
```

## 🔍 Verificação de Setup

O projeto inclui ferramentas para verificar se tudo está configurado corretamente:

```bash
npm run check-setup
```

Exemplo de saída:
```
============================================================
RELATÓRIO DE CONFIGURAÇÃO DO SUPABASE
============================================================

Status:
  Conectado: ✅
  Tabelas criadas: ✅
  Possui dados: ✅

============================================================

✅ Tudo pronto! Você pode iniciar o servidor com: npm run dev
```

### Diagnóstico de Problemas

Se encontrar erros, o script mostrará instruções específicas:

- ❌ **Credenciais inválidas**: Verifique o arquivo `.env`
- ❌ **Tabelas ausentes**: Execute as migrações SQL
- ⚠️ **Sem dados**: Execute `npm run seed` para popular
npm run preview  # Preview da build de produção
npm run lint     # Análise de código com ESLint
```

## 🚀 Deploy

### Opção 1: Vercel (Recomendado)
1. Conecte o repositório no [Vercel](https://vercel.com)
2. Configure as variáveis de ambiente
3. Deploy automático a cada push

### Opção 2: Netlify
1. Conecte o repositório no [Netlify](https://netlify.com)
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Configure as variáveis de ambiente

## 🔐 Segurança

O sistema implementa múltiplas camadas de segurança:
- ✅ Row Level Security (RLS) em todas as tabelas
- ✅ Autenticação JWT com Supabase Auth
- ✅ Validação de dados no cliente e servidor
- ✅ Proteção contra SQL injection
- ✅ CORS configurado
- ✅ Logs de auditoria completos

## 🌐 Banco de Dados

### Tabelas Principais
- `companies` - Empresas
- `users` - Usuários e permissões
- `projects` - Projetos
- `tasks` - Tarefas com Kanban
- `risks` - Gestão de riscos
- `messages` - Sistema de mensagens
- `notifications` - Notificações
- `feedbacks` - Feedback dos usuários
- `training_modules` - Treinamentos
- `audit_logs` - Logs de auditoria

## 👥 Níveis de Acesso

| Papel | Permissões |
|-------|------------|
| **Admin SAAS** | Acesso total, gestão de todas empresas |
| **Gerente de Projeto** | Gestão de projetos, equipes e relatórios |
| **Consultor** | Execução de tarefas e atualizações |
| **Trainee** | Visualização e participação em treinamentos |
| **Diretor Cliente** | Visão executiva e relatórios estratégicos |

## 🆘 Suporte

**Documentação**: Consulte `SUPABASE_SETUP.md` para setup detalhado

**Problemas comuns**:
- Erro de conexão? Verifique as credenciais no `.env`
- Tabelas não encontradas? Execute as migrações
- WebSocket failed? URL do Supabase está correta?

## 📝 Licença

Este projeto está sob a licença MIT - veja o arquivo LICENSE para detalhes.

---

**Desenvolvido com ❤️ usando React + TypeScript + Supabase**
