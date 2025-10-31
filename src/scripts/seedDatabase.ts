import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function seedDatabase() {
  console.log('Starting database seeding...');

  try {
    console.log('Inserting companies...');
    const { data: companies, error: companiesError } = await supabase
      .from('companies')
      .insert([
        {
          name: 'Hospital Santa Maria Ltda',
          fantasy_name: 'Hospital Santa Maria',
          cnpj: '12.345.678/0001-90',
          email: 'contato@hospitalsantamaria.com.br',
          phone: '(11) 3456-7890',
          address: {
            street: 'Rua das Flores, 123',
            city: 'São Paulo',
            state: 'SP',
            zipCode: '01234-567'
          },
          contract_data: {
            startDate: '2024-01-15',
            endDate: '2024-12-31',
            value: 850000,
            status: 'active'
          }
        },
        {
          name: 'Indústria ABC Ltda',
          fantasy_name: 'ABC Indústria',
          cnpj: '98.765.432/0001-10',
          email: 'ti@abcindustria.com.br',
          phone: '(11) 9876-5432',
          address: {
            street: 'Av. Industrial, 456',
            city: 'São Bernardo do Campo',
            state: 'SP',
            zipCode: '09876-543'
          },
          contract_data: {
            startDate: '2024-02-01',
            endDate: '2024-08-31',
            value: 450000,
            status: 'active'
          }
        }
      ])
      .select();

    if (companiesError) throw companiesError;
    console.log(`✓ Inserted ${companies?.length} companies`);

    const company1Id = companies![0].id;
    const company2Id = companies![1].id;

    console.log('Inserting users...');
    const { data: users, error: usersError } = await supabase
      .from('users')
      .insert([
        {
          name: 'Maria Silva',
          email: 'maria.silva@erptech.com.br',
          role: 'admin_saas',
          avatar: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1',
          company_id: null,
          permissions: ['all'],
          is_active: true,
          last_login: new Date().toISOString()
        },
        {
          name: 'João Santos',
          email: 'joao.santos@erptech.com.br',
          role: 'consultant',
          company_id: null,
          permissions: ['projects.read', 'tasks.write', 'communication.write'],
          is_active: true,
          last_login: new Date().toISOString()
        },
        {
          name: 'Ana Costa',
          email: 'ana.costa@erptech.com.br',
          role: 'consultant',
          company_id: null,
          permissions: ['projects.read', 'tasks.write', 'training.write'],
          is_active: true,
          last_login: new Date().toISOString()
        },
        {
          name: 'Roberto Cliente',
          email: 'roberto@hospitalsantamaria.com.br',
          role: 'project_manager',
          company_id: company1Id,
          permissions: ['projects.read', 'tasks.read', 'reports.read'],
          is_active: true,
          last_login: new Date().toISOString()
        },
        {
          name: 'Carlos Diretor',
          email: 'carlos@abcindustria.com.br',
          role: 'client_director',
          company_id: company2Id,
          permissions: ['projects.read', 'reports.read', 'costs.read'],
          is_active: true,
          last_login: new Date().toISOString()
        }
      ])
      .select();

    if (usersError) throw usersError;
    console.log(`✓ Inserted ${users?.length} users`);

    const mariaId = users![0].id;
    const joaoId = users![1].id;
    const anaId = users![2].id;
    const robertoId = users![3].id;

    console.log('Inserting projects...');
    const { data: projects, error: projectsError } = await supabase
      .from('projects')
      .insert([
        {
          name: 'ERP Implantação - Hospital Santa Maria',
          description: 'Implementação completa do sistema ERP para gestão hospitalar',
          company_id: company1Id,
          status: 'in_progress',
          progress: 75,
          start_date: '2024-01-15',
          end_date: '2024-06-30',
          budget: 850000,
          spent: 620000,
          manager_id: mariaId,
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
          ]
        },
        {
          name: 'Sistema Financeiro - Indústria ABC',
          description: 'Implementação do módulo financeiro do ERP',
          company_id: company2Id,
          status: 'review',
          progress: 90,
          start_date: '2024-02-01',
          end_date: '2024-05-15',
          budget: 450000,
          spent: 425000,
          manager_id: mariaId,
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
          ]
        }
      ])
      .select();

    if (projectsError) throw projectsError;
    console.log(`✓ Inserted ${projects?.length} projects`);

    const project1Id = projects![0].id;
    const project2Id = projects![1].id;

    console.log('Inserting project team members...');
    await supabase.from('project_team').insert([
      { project_id: project1Id, user_id: joaoId },
      { project_id: project1Id, user_id: anaId },
      { project_id: project2Id, user_id: joaoId }
    ]);
    console.log('✓ Inserted project team members');

    console.log('Inserting tasks...');
    const { data: tasks, error: tasksError } = await supabase
      .from('tasks')
      .insert([
        {
          title: 'Migração de dados financeiros',
          description: 'Transferir dados históricos do sistema legado para o novo ERP',
          status: 'in_progress',
          priority: 'high',
          assignee_id: joaoId,
          reporter_id: mariaId,
          due_date: '2024-03-15',
          project_id: project1Id,
          phase_id: 'phase3',
          progress: 60,
          tags: ['migração', 'dados', 'financeiro'],
          estimated_hours: 40,
          actual_hours: 28
        },
        {
          title: 'Configuração módulo RH',
          description: 'Setup inicial do módulo de recursos humanos',
          status: 'completed',
          priority: 'medium',
          assignee_id: anaId,
          reporter_id: mariaId,
          due_date: '2024-03-10',
          project_id: project1Id,
          phase_id: 'phase2',
          progress: 100,
          tags: ['configuração', 'rh'],
          estimated_hours: 24,
          actual_hours: 22
        },
        {
          title: 'Treinamento usuários finais',
          description: 'Capacitação da equipe do cliente no novo sistema',
          status: 'pending',
          priority: 'critical',
          assignee_id: mariaId,
          reporter_id: robertoId,
          due_date: '2024-03-20',
          project_id: project1Id,
          progress: 0,
          tags: ['treinamento', 'usuários'],
          estimated_hours: 16,
          actual_hours: 0
        }
      ])
      .select();

    if (tasksError) throw tasksError;
    console.log(`✓ Inserted ${tasks?.length} tasks`);

    const task1Id = tasks![0].id;

    console.log('Inserting task comments...');
    await supabase.from('task_comments').insert([
      {
        task_id: task1Id,
        content: 'Iniciando a migração dos dados de contas a pagar',
        author_id: joaoId
      }
    ]);
    console.log('✓ Inserted task comments');

    console.log('Inserting risks...');
    const { data: risks, error: risksError } = await supabase
      .from('risks')
      .insert([
        {
          title: 'Atraso na migração de dados',
          description: 'Complexidade dos dados legados maior que o esperado',
          level: 'high',
          status: 'mitigating',
          probability: 70,
          impact: 80,
          risk_score: 56,
          mitigation: 'Equipe adicional alocada para análise de dados. Desenvolvimento de scripts automatizados.',
          action_plan: [
            {
              id: 'ap1',
              description: 'Contratar consultor especialista em migração',
              responsible: { id: mariaId, name: 'Maria Silva' },
              dueDate: '2024-03-12',
              status: 'in_progress',
              createdAt: new Date().toISOString()
            },
            {
              id: 'ap2',
              description: 'Desenvolver scripts de validação automática',
              responsible: { id: joaoId, name: 'João Santos' },
              dueDate: '2024-03-15',
              status: 'pending',
              createdAt: new Date().toISOString()
            }
          ],
          owner_id: mariaId,
          project_id: project1Id,
          company_id: company1Id
        },
        {
          title: 'Resistência da equipe cliente',
          description: 'Possível resistência à mudança por parte dos usuários',
          level: 'medium',
          status: 'identified',
          probability: 50,
          impact: 60,
          risk_score: 30,
          mitigation: 'Plano de comunicação e treinamento intensivo em desenvolvimento',
          action_plan: [
            {
              id: 'ap3',
              description: 'Criar plano de comunicação detalhado',
              responsible: { id: anaId, name: 'Ana Costa' },
              dueDate: '2024-03-18',
              status: 'pending',
              createdAt: new Date().toISOString()
            }
          ],
          owner_id: mariaId,
          project_id: project1Id,
          company_id: company1Id
        }
      ])
      .select();

    if (risksError) throw risksError;
    console.log(`✓ Inserted ${risks?.length} risks`);

    console.log('Inserting messages...');
    const { data: messages, error: messagesError } = await supabase
      .from('messages')
      .insert([
        {
          content: 'A migração dos dados financeiros está 60% concluída. Encontramos algumas inconsistências que estão sendo tratadas.',
          sender_id: joaoId,
          type: 'text',
          project_id: project1Id,
          company_id: company1Id,
          is_read: false
        },
        {
          content: 'Excelente! Precisamos agendar uma reunião para revisar os dados antes do go-live. @Roberto Cliente',
          sender_id: mariaId,
          type: 'mention',
          project_id: project1Id,
          company_id: company1Id,
          is_read: true
        },
        {
          content: 'O treinamento da equipe foi agendado para a próxima semana. Preparei o material de apoio.',
          sender_id: anaId,
          type: 'text',
          project_id: project1Id,
          company_id: company1Id,
          is_read: true
        }
      ])
      .select();

    if (messagesError) throw messagesError;
    console.log(`✓ Inserted ${messages?.length} messages`);

    const message1Id = messages![0].id;
    const message2Id = messages![1].id;
    const message3Id = messages![2].id;

    console.log('Inserting message recipients...');
    await supabase.from('message_recipients').insert([
      { message_id: message1Id, user_id: mariaId },
      { message_id: message1Id, user_id: robertoId },
      { message_id: message2Id, user_id: joaoId },
      { message_id: message2Id, user_id: robertoId },
      { message_id: message3Id, user_id: mariaId }
    ]);
    console.log('✓ Inserted message recipients');

    console.log('Inserting message mentions...');
    await supabase.from('message_mentions').insert([
      { message_id: message2Id, user_id: robertoId }
    ]);
    console.log('✓ Inserted message mentions');

    console.log('Inserting training modules...');
    const { data: trainingModules, error: trainingError } = await supabase
      .from('training_modules')
      .insert([
        {
          title: 'Introdução ao Sistema ERP',
          description: 'Módulo introdutório sobre conceitos básicos do ERP',
          type: 'video',
          content: 'https://example.com/video1',
          duration: 30,
          company_id: company1Id,
          project_id: project1Id,
          is_required: true,
          order: 1
        },
        {
          title: 'Módulo Financeiro - Básico',
          description: 'Treinamento básico do módulo financeiro',
          type: 'interactive',
          content: 'Conteúdo interativo sobre o módulo financeiro',
          duration: 45,
          company_id: company1Id,
          project_id: project1Id,
          is_required: true,
          order: 2
        },
        {
          title: 'Avaliação Final',
          description: 'Teste de conhecimento sobre o sistema',
          type: 'quiz',
          content: 'Quiz com 20 questões sobre o sistema ERP',
          duration: 20,
          company_id: company1Id,
          project_id: project1Id,
          is_required: true,
          order: 3
        }
      ])
      .select();

    if (trainingError) throw trainingError;
    console.log(`✓ Inserted ${trainingModules?.length} training modules`);

    console.log('Inserting feedbacks...');
    const { data: feedbacks, error: feedbacksError } = await supabase
      .from('feedbacks')
      .insert([
        {
          user_id: robertoId,
          company_id: company1Id,
          project_id: project1Id,
          type: 'satisfaction',
          rating: 4,
          title: 'Ótimo progresso no projeto',
          description: 'A equipe está muito bem organizada e o sistema está ficando excelente.',
          category: 'project_management',
          status: 'open'
        }
      ])
      .select();

    if (feedbacksError) throw feedbacksError;
    console.log(`✓ Inserted ${feedbacks?.length} feedbacks`);

    console.log('Inserting notifications...');
    const { data: notifications, error: notificationsError } = await supabase
      .from('notifications')
      .insert([
        {
          user_id: mariaId,
          company_id: company1Id,
          type: 'deadline_approaching',
          title: 'Prazo se aproximando',
          message: 'A tarefa "Migração de dados financeiros" vence em 2 dias',
          is_read: false,
          action_url: '/tasks/1'
        },
        {
          user_id: robertoId,
          company_id: company1Id,
          type: 'message_received',
          title: 'Nova mensagem',
          message: 'Maria Silva mencionou você em uma mensagem',
          is_read: false,
          action_url: '/communication'
        },
        {
          user_id: mariaId,
          company_id: company1Id,
          type: 'risk_identified',
          title: 'Novo risco identificado',
          message: 'Um novo risco de nível alto foi identificado no projeto',
          is_read: true,
          action_url: '/risks/2'
        }
      ])
      .select();

    if (notificationsError) throw notificationsError;
    console.log(`✓ Inserted ${notifications?.length} notifications`);

    console.log('Inserting audit logs...');
    await supabase.from('audit_logs').insert([
      {
        user_id: mariaId,
        company_id: company1Id,
        action: 'task.update',
        resource: 'task',
        resource_id: task1Id,
        details: {
          field: 'progress',
          oldValue: 50,
          newValue: 60
        },
        ip_address: '192.168.1.100',
        user_agent: 'Mozilla/5.0...'
      },
      {
        user_id: joaoId,
        company_id: company1Id,
        action: 'message.send',
        resource: 'message',
        resource_id: message1Id,
        details: {
          projectId: project1Id,
          recipients: [mariaId, robertoId]
        },
        ip_address: '192.168.1.101',
        user_agent: 'Mozilla/5.0...'
      }
    ]);
    console.log('✓ Inserted audit logs');

    console.log('\n✅ Database seeding completed successfully!');
    console.log('\nSummary:');
    console.log(`- Companies: ${companies?.length}`);
    console.log(`- Users: ${users?.length}`);
    console.log(`- Projects: ${projects?.length}`);
    console.log(`- Tasks: ${tasks?.length}`);
    console.log(`- Risks: ${risks?.length}`);
    console.log(`- Messages: ${messages?.length}`);
    console.log(`- Training Modules: ${trainingModules?.length}`);
    console.log(`- Feedbacks: ${feedbacks?.length}`);
    console.log(`- Notifications: ${notifications?.length}`);

  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

seedDatabase();
