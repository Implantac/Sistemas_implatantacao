import { Company, User, Project, Task, Risk, Message, KPI, TrainingModule, AuditLog, Feedback, Notification } from '../types';

// Empresas (multi-tenant)
export const companies: Company[] = [
  {
    id: '1',
    name: 'Hospital Santa Maria Ltda',
    fantasyName: 'Hospital Santa Maria',
    cnpj: '12.345.678/0001-90',
    email: 'contato@hospitalsantamaria.com.br',
    phone: '(11) 3456-7890',
    address: {
      street: 'Rua das Flores, 123',
      city: 'São Paulo',
      state: 'SP',
      zipCode: '01234-567'
    },
    contractData: {
      startDate: '2024-01-15',
      endDate: '2024-12-31',
      value: 850000,
      status: 'active'
    },
    createdAt: '2024-01-10T10:00:00Z',
    updatedAt: '2024-03-10T15:30:00Z'
  },
  {
    id: '2',
    name: 'Indústria ABC Ltda',
    fantasyName: 'ABC Indústria',
    cnpj: '98.765.432/0001-10',
    email: 'ti@abcindustria.com.br',
    phone: '(11) 9876-5432',
    address: {
      street: 'Av. Industrial, 456',
      city: 'São Bernardo do Campo',
      state: 'SP',
      zipCode: '09876-543'
    },
    contractData: {
      startDate: '2024-02-01',
      endDate: '2024-08-31',
      value: 450000,
      status: 'active'
    },
    createdAt: '2024-01-25T14:00:00Z',
    updatedAt: '2024-03-08T09:15:00Z'
  }
];

// Usuário atual (Admin SaaS)
export let currentUser: User = {
  id: '1',
  name: 'Maria Silva',
  email: 'maria.silva@erptech.com.br',
  role: 'admin_saas',
  avatar: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1',
  companyId: 'saas_company',
  permissions: ['all'],
  isActive: true,
  lastLogin: '2024-03-10T08:30:00Z',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-03-10T08:30:00Z'
};

// Usuários de empresas diferentes
export const users: User[] = [
  currentUser,
  {
    id: '2',
    name: 'João Santos',
    email: 'joao.santos@erptech.com.br',
    role: 'consultant',
    companyId: 'saas_company',
    permissions: ['projects.read', 'tasks.write', 'communication.write'],
    isActive: true,
    lastLogin: '2024-03-10T14:20:00Z',
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-03-10T14:20:00Z'
  },
  {
    id: '3',
    name: 'Ana Costa',
    email: 'ana.costa@erptech.com.br',
    role: 'consultant',
    companyId: 'saas_company',
    permissions: ['projects.read', 'tasks.write', 'training.write'],
    isActive: true,
    lastLogin: '2024-03-10T16:45:00Z',
    createdAt: '2024-01-20T09:30:00Z',
    updatedAt: '2024-03-10T16:45:00Z'
  },
  {
    id: '4',
    name: 'Roberto Cliente',
    email: 'roberto@hospitalsantamaria.com.br',
    role: 'project_manager',
    companyId: '1',
    permissions: ['projects.read', 'tasks.read', 'reports.read'],
    isActive: true,
    lastLogin: '2024-03-10T11:15:00Z',
    createdAt: '2024-01-16T14:00:00Z',
    updatedAt: '2024-03-10T11:15:00Z'
  },
  {
    id: '5',
    name: 'Carlos Diretor',
    email: 'carlos@abcindustria.com.br',
    role: 'client_director',
    companyId: '2',
    permissions: ['projects.read', 'reports.read', 'costs.read'],
    isActive: true,
    lastLogin: '2024-03-09T17:30:00Z',
    createdAt: '2024-02-02T10:00:00Z',
    updatedAt: '2024-03-09T17:30:00Z'
  }
];

export const projects: Project[] = [
  {
    id: '1',
    name: 'ERP Implantação - Hospital Santa Maria',
    description: 'Implementação completa do sistema ERP para gestão hospitalar',
    companyId: '1',
    status: 'in_progress',
    progress: 75,
    startDate: '2024-01-15',
    endDate: '2024-06-30',
    budget: 850000,
    spent: 620000,
    manager: currentUser,
    team: [users[1], users[2]],
    phases: [
      {
        id: 'phase1',
        name: 'Análise e Planejamento',
        description: 'Levantamento de requisitos e planejamento da implementação',
        status: 'completed',
        progress: 100,
        startDate: '2024-01-15',
        endDate: '2024-02-15',
        tasks: [],
        dependencies: []
      },
      {
        id: 'phase2',
        name: 'Configuração do Sistema',
        description: 'Configuração inicial dos módulos do ERP',
        status: 'in_progress',
        progress: 80,
        startDate: '2024-02-16',
        endDate: '2024-04-15',
        tasks: [],
        dependencies: ['phase1']
      },
      {
        id: 'phase3',
        name: 'Migração de Dados',
        description: 'Migração dos dados do sistema legado',
        status: 'in_progress',
        progress: 60,
        startDate: '2024-03-01',
        endDate: '2024-05-15',
        tasks: [],
        dependencies: ['phase2']
      }
    ],
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-03-10T15:30:00Z'
  },
  {
    id: '2',
    name: 'Sistema Financeiro - Indústria ABC',
    description: 'Implementação do módulo financeiro do ERP',
    companyId: '2',
    status: 'review',
    progress: 90,
    startDate: '2024-02-01',
    endDate: '2024-05-15',
    budget: 450000,
    spent: 425000,
    manager: currentUser,
    team: [users[1]],
    phases: [
      {
        id: 'phase1',
        name: 'Configuração Financeira',
        description: 'Setup do módulo financeiro',
        status: 'completed',
        progress: 100,
        startDate: '2024-02-01',
        endDate: '2024-03-15',
        tasks: [],
        dependencies: []
      },
      {
        id: 'phase2',
        name: 'Testes e Homologação',
        description: 'Testes do sistema financeiro',
        status: 'in_progress',
        progress: 85,
        startDate: '2024-03-16',
        endDate: '2024-04-30',
        tasks: [],
        dependencies: ['phase1']
      }
    ],
    createdAt: '2024-02-01T09:00:00Z',
    updatedAt: '2024-03-10T14:20:00Z'
  }
];

export const tasks: Task[] = [
  {
    id: '1',
    title: 'Migração de dados financeiros',
    description: 'Transferir dados históricos do sistema legado para o novo ERP',
    status: 'in_progress',
    priority: 'high',
    assignee: users[1],
    reporter: currentUser,
    dueDate: '2024-03-15',
    projectId: '1',
    phaseId: 'phase3',
    progress: 60,
    tags: ['migração', 'dados', 'financeiro'],
    comments: [
      {
        id: 'c1',
        content: 'Iniciando a migração dos dados de contas a pagar',
        author: users[1],
        createdAt: '2024-03-08T10:00:00Z'
      }
    ],
    attachments: [],
    estimatedHours: 40,
    actualHours: 28,
    createdAt: '2024-03-01T09:00:00Z',
    updatedAt: '2024-03-10T14:30:00Z'
  },
  {
    id: '2',
    title: 'Configuração módulo RH',
    description: 'Setup inicial do módulo de recursos humanos',
    status: 'completed',
    priority: 'medium',
    assignee: users[2],
    reporter: currentUser,
    dueDate: '2024-03-10',
    projectId: '1',
    phaseId: 'phase2',
    progress: 100,
    tags: ['configuração', 'rh'],
    comments: [],
    attachments: [],
    estimatedHours: 24,
    actualHours: 22,
    createdAt: '2024-02-20T10:00:00Z',
    updatedAt: '2024-03-10T16:00:00Z'
  },
  {
    id: '3',
    title: 'Treinamento usuários finais',
    description: 'Capacitação da equipe do cliente no novo sistema',
    status: 'pending',
    priority: 'critical',
    assignee: currentUser,
    reporter: users[3],
    dueDate: '2024-03-20',
    projectId: '1',
    progress: 0,
    tags: ['treinamento', 'usuários'],
    comments: [],
    attachments: [],
    estimatedHours: 16,
    actualHours: 0,
    createdAt: '2024-03-05T14:00:00Z',
    updatedAt: '2024-03-05T14:00:00Z'
  }
];

export const risks: Risk[] = [
  {
    id: '1',
    title: 'Atraso na migração de dados',
    description: 'Complexidade dos dados legados maior que o esperado',
    level: 'high',
    status: 'mitigating',
    probability: 70,
    impact: 80,
    riskScore: 56,
    mitigation: 'Equipe adicional alocada para análise de dados. Desenvolvimento de scripts automatizados.',
    actionPlan: [
      {
        id: 'ap1',
        description: 'Contratar consultor especialista em migração',
        responsible: currentUser,
        dueDate: '2024-03-12',
        status: 'in_progress',
        createdAt: '2024-03-08T10:00:00Z'
      },
      {
        id: 'ap2',
        description: 'Desenvolver scripts de validação automática',
        responsible: users[1],
        dueDate: '2024-03-15',
        status: 'pending',
        createdAt: '2024-03-08T10:00:00Z'
      }
    ],
    owner: currentUser,
    projectId: '1',
    companyId: '1',
    createdAt: '2024-03-01T10:00:00Z',
    updatedAt: '2024-03-10T15:00:00Z'
  },
  {
    id: '2',
    title: 'Resistência da equipe cliente',
    description: 'Possível resistência à mudança por parte dos usuários',
    level: 'medium',
    status: 'identified',
    probability: 50,
    impact: 60,
    riskScore: 30,
    mitigation: 'Plano de comunicação e treinamento intensivo em desenvolvimento',
    actionPlan: [
      {
        id: 'ap3',
        description: 'Criar plano de comunicação detalhado',
        responsible: users[2],
        dueDate: '2024-03-18',
        status: 'pending',
        createdAt: '2024-03-05T14:00:00Z'
      }
    ],
    owner: currentUser,
    projectId: '1',
    companyId: '1',
    createdAt: '2024-02-28T09:00:00Z',
    updatedAt: '2024-03-05T14:00:00Z'
  }
];

export const messages: Message[] = [
  {
    id: '1',
    content: 'A migração dos dados financeiros está 60% concluída. Encontramos algumas inconsistências que estão sendo tratadas.',
    sender: users[1],
    recipients: [currentUser, users[3]],
    timestamp: '2024-03-10T14:30:00Z',
    type: 'text',
    projectId: '1',
    companyId: '1',
    isRead: false
  },
  {
    id: '2',
    content: 'Excelente! Precisamos agendar uma reunião para revisar os dados antes do go-live. @Roberto Cliente',
    sender: currentUser,
    recipients: [users[1], users[3]],
    timestamp: '2024-03-10T14:35:00Z',
    type: 'mention',
    projectId: '1',
    companyId: '1',
    mentions: [users[3]],
    isRead: true
  },
  {
    id: '3',
    content: 'O treinamento da equipe foi agendado para a próxima semana. Preparei o material de apoio.',
    sender: users[2],
    recipients: [currentUser],
    timestamp: '2024-03-10T15:00:00Z',
    type: 'text',
    projectId: '1',
    companyId: '1',
    isRead: true
  }
];

export const kpis: KPI[] = [
  {
    title: 'Progresso Geral',
    value: 75,
    unit: '%',
    trend: 'up',
    change: 5,
    target: 100,
    period: 'Mensal',
    companyId: '1'
  },
  {
    title: 'Tarefas Concluídas',
    value: 18,
    unit: 'tarefas',
    trend: 'up',
    change: 3,
    period: 'Semanal'
  },
  {
    title: 'Orçamento Utilizado',
    value: 73,
    unit: '%',
    trend: 'stable',
    change: 0,
    target: 75,
    period: 'Mensal',
    companyId: '1'
  },
  {
    title: 'Riscos Ativos',
    value: 2,
    unit: 'riscos',
    trend: 'down',
    change: -1,
    period: 'Atual'
  },
  {
    title: 'Satisfação Cliente',
    value: 4.2,
    unit: '/5',
    trend: 'up',
    change: 0.3,
    target: 4.5,
    period: 'Trimestral',
    companyId: '1'
  },
  {
    title: 'Usuários Treinados',
    value: 45,
    unit: 'usuários',
    trend: 'up',
    change: 12,
    target: 60,
    period: 'Mensal',
    companyId: '1'
  }
];

export const trainingModules: TrainingModule[] = [
  {
    id: '1',
    title: 'Introdução ao Sistema ERP',
    module: 'Comercial',
    description: 'Módulo introdutório sobre conceitos básicos do ERP',
    type: 'video',
    content: 'https://example.com/video1',
    duration: 30,
    companyId: '1',
    projectId: '1',
    isRequired: true,
    order: 1,
    createdAt: '2024-02-01T10:00:00Z',
    updatedAt: '2024-02-01T10:00:00Z'
  },
  {
    id: '2',
    title: 'Módulo Financeiro - Básico',
    module: 'Faturamento',
    description: 'Treinamento básico do módulo financeiro',
    type: 'interactive',
    content: 'Conteúdo interativo sobre o módulo financeiro',
    duration: 45,
    companyId: '1',
    projectId: '1',
    isRequired: true,
    order: 2,
    createdAt: '2024-02-05T14:00:00Z',
    updatedAt: '2024-02-05T14:00:00Z'
  },
  {
    id: '3',
    title: 'Avaliação Final',
    module: 'Comercial',
    description: 'Teste de conhecimento sobre o sistema',
    type: 'quiz',
    content: 'Quiz com 20 questões sobre o sistema ERP',
    duration: 20,
    companyId: '1',
    projectId: '1',
    isRequired: true,
    order: 3,
    createdAt: '2024-02-10T09:00:00Z',
    updatedAt: '2024-02-10T09:00:00Z'
  }
];

export const auditLogs: AuditLog[] = [
  {
    id: '1',
    userId: '1',
    companyId: '1',
    organizationId: '1',
    action: 'task.update',
    resource: 'task',
    resourceId: '1',
    details: {
      field: 'progress',
      oldValue: 50,
      newValue: 60
    },
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0...',
    timestamp: '2024-03-10T14:30:00Z'
  },
  {
    id: '2',
    userId: '2',
    companyId: '1',
    organizationId: '1',
    action: 'message.send',
    resource: 'message',
    resourceId: '1',
    details: {
      projectId: '1',
      recipients: ['1', '4']
    },
    ipAddress: '192.168.1.101',
    userAgent: 'Mozilla/5.0...',
    timestamp: '2024-03-10T14:30:00Z'
  }
];

export const feedbacks: Feedback[] = [
  {
    id: '1',
    userId: '4',
    companyId: '1',
    projectId: '1',
    type: 'satisfaction',
    rating: 4,
    title: 'Ótimo progresso no projeto',
    description: 'A equipe está muito bem organizada e o sistema está ficando excelente.',
    category: 'project_management',
    status: 'open',
    createdAt: '2024-03-08T16:00:00Z',
    updatedAt: '2024-03-08T16:00:00Z'
  },
  {
    id: '2',
    userId: '5',
    companyId: '2',
    type: 'feature_request',
    rating: 3,
    title: 'Sugestão de melhoria no relatório',
    description: 'Seria interessante ter mais opções de filtro nos relatórios financeiros.',
    category: 'reports',
    status: 'in_review',
    createdAt: '2024-03-05T10:30:00Z',
    updatedAt: '2024-03-07T14:20:00Z'
  }
];

export const notifications: Notification[] = [
  {
    id: '1',
    userId: '1',
    companyId: '1',
    type: 'deadline_approaching',
    title: 'Prazo se aproximando',
    message: 'A tarefa "Migração de dados financeiros" vence em 2 dias',
    isRead: false,
    actionUrl: '/tasks/1',
    createdAt: '2024-03-10T09:00:00Z'
  },
  {
    id: '2',
    userId: '4',
    companyId: '1',
    type: 'message_received',
    title: 'Nova mensagem',
    message: 'Maria Silva mencionou você em uma mensagem',
    isRead: false,
    actionUrl: '/communication',
    createdAt: '2024-03-10T14:35:00Z'
  },
  {
    id: '3',
    userId: '1',
    companyId: '1',
    type: 'risk_identified',
    title: 'Novo risco identificado',
    message: 'Um novo risco de nível alto foi identificado no projeto',
    isRead: true,
    actionUrl: '/risks/2',
    createdAt: '2024-03-05T14:00:00Z'
  }
];
