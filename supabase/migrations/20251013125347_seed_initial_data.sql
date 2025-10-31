/*
  # Seed Initial Data

  ## Overview
  This migration populates the database with sample data for testing and demonstration.

  ## Data Inserted
  - 2 Companies (Hospital and Industry)
  - 5 Users (Admin SaaS, Consultants, and Client users)
  - 2 Projects with phases
  - 3 Tasks with comments
  - 2 Risks with action plans
  - 3 Messages with recipients and mentions
  - 3 Training modules
  - 1 Feedback
  - 3 Notifications
  - 2 Audit logs
*/

-- Insert companies
INSERT INTO companies (id, name, fantasy_name, cnpj, email, phone, address, contract_data) VALUES
  (
    '11111111-1111-1111-1111-111111111111',
    'Hospital Santa Maria Ltda',
    'Hospital Santa Maria',
    '12.345.678/0001-90',
    'contato@hospitalsantamaria.com.br',
    '(11) 3456-7890',
    '{"street": "Rua das Flores, 123", "city": "São Paulo", "state": "SP", "zipCode": "01234-567"}',
    '{"startDate": "2024-01-15", "endDate": "2024-12-31", "value": 850000, "status": "active"}'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'Indústria ABC Ltda',
    'ABC Indústria',
    '98.765.432/0001-10',
    'ti@abcindustria.com.br',
    '(11) 9876-5432',
    '{"street": "Av. Industrial, 456", "city": "São Bernardo do Campo", "state": "SP", "zipCode": "09876-543"}',
    '{"startDate": "2024-02-01", "endDate": "2024-08-31", "value": 450000, "status": "active"}'
  )
ON CONFLICT (id) DO NOTHING;

-- Insert users
INSERT INTO users (id, name, email, role, avatar, company_id, permissions, is_active, last_login) VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Maria Silva',
    'maria.silva@erptech.com.br',
    'admin_saas',
    'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1',
    NULL,
    '["all"]',
    true,
    now()
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'João Santos',
    'joao.santos@erptech.com.br',
    'consultant',
    NULL,
    NULL,
    '["projects.read", "tasks.write", "communication.write"]',
    true,
    now()
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'Ana Costa',
    'ana.costa@erptech.com.br',
    'consultant',
    NULL,
    NULL,
    '["projects.read", "tasks.write", "training.write"]',
    true,
    now()
  ),
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'Roberto Cliente',
    'roberto@hospitalsantamaria.com.br',
    'project_manager',
    NULL,
    '11111111-1111-1111-1111-111111111111',
    '["projects.read", "tasks.read", "reports.read"]',
    true,
    now()
  ),
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    'Carlos Diretor',
    'carlos@abcindustria.com.br',
    'client_director',
    NULL,
    '22222222-2222-2222-2222-222222222222',
    '["projects.read", "reports.read", "costs.read"]',
    true,
    now()
  )
ON CONFLICT (id) DO NOTHING;

-- Insert projects
INSERT INTO projects (id, name, description, company_id, status, progress, start_date, end_date, budget, spent, manager_id, phases) VALUES
  (
    '10101010-1010-1010-1010-101010101010',
    'ERP Implantação - Hospital Santa Maria',
    'Implementação completa do sistema ERP para gestão hospitalar',
    '11111111-1111-1111-1111-111111111111',
    'in_progress',
    75,
    '2024-01-15',
    '2024-06-30',
    850000,
    620000,
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '[
      {
        "id": "phase1",
        "name": "Análise e Planejamento",
        "description": "Levantamento de requisitos e planejamento da implementação",
        "status": "completed",
        "progress": 100,
        "startDate": "2024-01-15",
        "endDate": "2024-02-15",
        "tasks": [],
        "dependencies": []
      },
      {
        "id": "phase2",
        "name": "Configuração do Sistema",
        "description": "Configuração inicial dos módulos do ERP",
        "status": "in_progress",
        "progress": 80,
        "startDate": "2024-02-16",
        "endDate": "2024-04-15",
        "tasks": [],
        "dependencies": ["phase1"]
      },
      {
        "id": "phase3",
        "name": "Migração de Dados",
        "description": "Migração dos dados do sistema legado",
        "status": "in_progress",
        "progress": 60,
        "startDate": "2024-03-01",
        "endDate": "2024-05-15",
        "tasks": [],
        "dependencies": ["phase2"]
      }
    ]'
  ),
  (
    '20202020-2020-2020-2020-202020202020',
    'Sistema Financeiro - Indústria ABC',
    'Implementação do módulo financeiro do ERP',
    '22222222-2222-2222-2222-222222222222',
    'review',
    90,
    '2024-02-01',
    '2024-05-15',
    450000,
    425000,
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '[
      {
        "id": "phase1",
        "name": "Configuração Financeira",
        "description": "Setup do módulo financeiro",
        "status": "completed",
        "progress": 100,
        "startDate": "2024-02-01",
        "endDate": "2024-03-15",
        "tasks": [],
        "dependencies": []
      },
      {
        "id": "phase2",
        "name": "Testes e Homologação",
        "description": "Testes do sistema financeiro",
        "status": "in_progress",
        "progress": 85,
        "startDate": "2024-03-16",
        "endDate": "2024-04-30",
        "tasks": [],
        "dependencies": ["phase1"]
      }
    ]'
  )
ON CONFLICT (id) DO NOTHING;

-- Insert project team members
INSERT INTO project_team (project_id, user_id) VALUES
  ('10101010-1010-1010-1010-101010101010', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  ('10101010-1010-1010-1010-101010101010', 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  ('20202020-2020-2020-2020-202020202020', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
ON CONFLICT (project_id, user_id) DO NOTHING;

-- Insert tasks
INSERT INTO tasks (id, title, description, status, priority, assignee_id, reporter_id, due_date, project_id, phase_id, progress, tags, estimated_hours, actual_hours) VALUES
  (
    '30303030-3030-3030-3030-303030303030',
    'Migração de dados financeiros',
    'Transferir dados históricos do sistema legado para o novo ERP',
    'in_progress',
    'high',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '2024-03-15',
    '10101010-1010-1010-1010-101010101010',
    'phase3',
    60,
    '["migração", "dados", "financeiro"]',
    40,
    28
  ),
  (
    '40404040-4040-4040-4040-404040404040',
    'Configuração módulo RH',
    'Setup inicial do módulo de recursos humanos',
    'completed',
    'medium',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '2024-03-10',
    '10101010-1010-1010-1010-101010101010',
    'phase2',
    100,
    '["configuração", "rh"]',
    24,
    22
  ),
  (
    '50505050-5050-5050-5050-505050505050',
    'Treinamento usuários finais',
    'Capacitação da equipe do cliente no novo sistema',
    'pending',
    'critical',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    '2024-03-20',
    '10101010-1010-1010-1010-101010101010',
    NULL,
    0,
    '["treinamento", "usuários"]',
    16,
    0
  )
ON CONFLICT (id) DO NOTHING;

-- Insert task comments
INSERT INTO task_comments (task_id, content, author_id) VALUES
  (
    '30303030-3030-3030-3030-303030303030',
    'Iniciando a migração dos dados de contas a pagar',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
  )
ON CONFLICT DO NOTHING;

-- Insert risks
INSERT INTO risks (id, title, description, level, status, probability, impact, risk_score, mitigation, action_plan, owner_id, project_id, company_id) VALUES
  (
    '60606060-6060-6060-6060-606060606060',
    'Atraso na migração de dados',
    'Complexidade dos dados legados maior que o esperado',
    'high',
    'mitigating',
    70,
    80,
    56,
    'Equipe adicional alocada para análise de dados. Desenvolvimento de scripts automatizados.',
    '[
      {
        "id": "ap1",
        "description": "Contratar consultor especialista em migração",
        "responsible": {"id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "name": "Maria Silva"},
        "dueDate": "2024-03-12",
        "status": "in_progress",
        "createdAt": "2024-03-08T10:00:00Z"
      },
      {
        "id": "ap2",
        "description": "Desenvolver scripts de validação automática",
        "responsible": {"id": "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "name": "João Santos"},
        "dueDate": "2024-03-15",
        "status": "pending",
        "createdAt": "2024-03-08T10:00:00Z"
      }
    ]',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '10101010-1010-1010-1010-101010101010',
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    '70707070-7070-7070-7070-707070707070',
    'Resistência da equipe cliente',
    'Possível resistência à mudança por parte dos usuários',
    'medium',
    'identified',
    50,
    60,
    30,
    'Plano de comunicação e treinamento intensivo em desenvolvimento',
    '[
      {
        "id": "ap3",
        "description": "Criar plano de comunicação detalhado",
        "responsible": {"id": "cccccccc-cccc-cccc-cccc-cccccccccccc", "name": "Ana Costa"},
        "dueDate": "2024-03-18",
        "status": "pending",
        "createdAt": "2024-03-05T14:00:00Z"
      }
    ]',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '10101010-1010-1010-1010-101010101010',
    '11111111-1111-1111-1111-111111111111'
  )
ON CONFLICT (id) DO NOTHING;

-- Insert messages
INSERT INTO messages (id, content, sender_id, type, project_id, company_id, is_read) VALUES
  (
    '80808080-8080-8080-8080-808080808080',
    'A migração dos dados financeiros está 60% concluída. Encontramos algumas inconsistências que estão sendo tratadas.',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'text',
    '10101010-1010-1010-1010-101010101010',
    '11111111-1111-1111-1111-111111111111',
    false
  ),
  (
    '90909090-9090-9090-9090-909090909090',
    'Excelente! Precisamos agendar uma reunião para revisar os dados antes do go-live. @Roberto Cliente',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'mention',
    '10101010-1010-1010-1010-101010101010',
    '11111111-1111-1111-1111-111111111111',
    true
  ),
  (
    'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0',
    'O treinamento da equipe foi agendado para a próxima semana. Preparei o material de apoio.',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'text',
    '10101010-1010-1010-1010-101010101010',
    '11111111-1111-1111-1111-111111111111',
    true
  )
ON CONFLICT (id) DO NOTHING;

-- Insert message recipients
INSERT INTO message_recipients (message_id, user_id) VALUES
  ('80808080-8080-8080-8080-808080808080', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  ('80808080-8080-8080-8080-808080808080', 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  ('90909090-9090-9090-9090-909090909090', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  ('90909090-9090-9090-9090-909090909090', 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  ('a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
ON CONFLICT (message_id, user_id) DO NOTHING;

-- Insert message mentions
INSERT INTO message_mentions (message_id, user_id) VALUES
  ('90909090-9090-9090-9090-909090909090', 'dddddddd-dddd-dddd-dddd-dddddddddddd')
ON CONFLICT (message_id, user_id) DO NOTHING;

-- Insert training modules
INSERT INTO training_modules (id, title, description, type, content, duration, company_id, project_id, is_required, "order") VALUES
  (
    'b0b0b0b0-b0b0-b0b0-b0b0-b0b0b0b0b0b0',
    'Introdução ao Sistema ERP',
    'Módulo introdutório sobre conceitos básicos do ERP',
    'video',
    'https://example.com/video1',
    30,
    '11111111-1111-1111-1111-111111111111',
    '10101010-1010-1010-1010-101010101010',
    true,
    1
  ),
  (
    'c0c0c0c0-c0c0-c0c0-c0c0-c0c0c0c0c0c0',
    'Módulo Financeiro - Básico',
    'Treinamento básico do módulo financeiro',
    'interactive',
    'Conteúdo interativo sobre o módulo financeiro',
    45,
    '11111111-1111-1111-1111-111111111111',
    '10101010-1010-1010-1010-101010101010',
    true,
    2
  ),
  (
    'd0d0d0d0-d0d0-d0d0-d0d0-d0d0d0d0d0d0',
    'Avaliação Final',
    'Teste de conhecimento sobre o sistema',
    'quiz',
    'Quiz com 20 questões sobre o sistema ERP',
    20,
    '11111111-1111-1111-1111-111111111111',
    '10101010-1010-1010-1010-101010101010',
    true,
    3
  )
ON CONFLICT (id) DO NOTHING;

-- Insert feedbacks
INSERT INTO feedbacks (id, user_id, company_id, project_id, type, rating, title, description, category, status) VALUES
  (
    'e0e0e0e0-e0e0-e0e0-e0e0-e0e0e0e0e0e0',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    '11111111-1111-1111-1111-111111111111',
    '10101010-1010-1010-1010-101010101010',
    'satisfaction',
    4,
    'Ótimo progresso no projeto',
    'A equipe está muito bem organizada e o sistema está ficando excelente.',
    'project_management',
    'open'
  )
ON CONFLICT (id) DO NOTHING;

-- Insert notifications
INSERT INTO notifications (id, user_id, company_id, type, title, message, is_read, action_url) VALUES
  (
    'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    'deadline_approaching',
    'Prazo se aproximando',
    'A tarefa "Migração de dados financeiros" vence em 2 dias',
    false,
    '/tasks/1'
  ),
  (
    'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    '11111111-1111-1111-1111-111111111111',
    'message_received',
    'Nova mensagem',
    'Maria Silva mencionou você em uma mensagem',
    false,
    '/communication'
  ),
  (
    'f2f2f2f2-f2f2-f2f2-f2f2-f2f2f2f2f2f2',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    'risk_identified',
    'Novo risco identificado',
    'Um novo risco de nível alto foi identificado no projeto',
    true,
    '/risks/2'
  )
ON CONFLICT (id) DO NOTHING;

-- Insert audit logs
INSERT INTO audit_logs (user_id, company_id, action, resource, resource_id, details, ip_address, user_agent) VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    'task.update',
    'task',
    '30303030-3030-3030-3030-303030303030',
    '{"field": "progress", "oldValue": 50, "newValue": 60}',
    '192.168.1.100',
    'Mozilla/5.0...'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '11111111-1111-1111-1111-111111111111',
    'message.send',
    'message',
    '80808080-8080-8080-8080-808080808080',
    '{"projectId": "10101010-1010-1010-1010-101010101010", "recipients": ["aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "dddddddd-dddd-dddd-dddd-dddddddddddd"]}',
    '192.168.1.101',
    'Mozilla/5.0...'
  );
