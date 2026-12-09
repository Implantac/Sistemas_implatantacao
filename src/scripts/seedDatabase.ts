import 'dotenv/config';
import bcrypt from 'bcrypt';
import { transaction } from '../lib/database';

type SeedCompany = {
  name: string;
  fantasyName: string;
  cnpj: string;
  email: string;
  phone: string;
  segment: string;
  implantedSystem: string;
  responsibleName: string;
};

type SeedUser = {
  name: string;
  email: string;
  role: 'admin_saas' | 'project_manager' | 'consultant' | 'client_director';
  companyKey?: 'alpha' | 'beta';
  department?: string;
};

const PASSWORD = 'Password1';

const companiesSeed: Record<'alpha' | 'beta', SeedCompany> = {
  alpha: {
    name: 'Hospital Santa Maria Ltda',
    fantasyName: 'Hospital Santa Maria',
    cnpj: '12.345.678/0001-90',
    email: 'contato@hospitalsantamaria.com.br',
    phone: '(11) 3456-7890',
    segment: 'Saude',
    implantedSystem: 'ERP Hospitalar',
    responsibleName: 'Mariana Souza'
  },
  beta: {
    name: 'Industria ABC Ltda',
    fantasyName: 'ABC Industria',
    cnpj: '98.765.432/0001-10',
    email: 'ti@abcindustria.com.br',
    phone: '(11) 9876-5432',
    segment: 'Industria',
    implantedSystem: 'ERP Industrial',
    responsibleName: 'Carlos Mendes'
  }
};

const usersSeed: SeedUser[] = [
  { name: 'Admin USE', email: 'admin@use.com', role: 'admin_saas', department: 'Diretoria' },
  { name: 'Paula Gerente', email: 'paula.gerente@use.com', role: 'project_manager', companyKey: 'alpha', department: 'Implantacao' },
  { name: 'Rafael Consultor', email: 'rafael.consultor@use.com', role: 'consultant', companyKey: 'alpha', department: 'Consultoria' },
  { name: 'Bianca Cliente', email: 'bianca.cliente@abc.com', role: 'client_director', companyKey: 'beta', department: 'Operacoes' }
];

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);

const tableExists = async (client: any, tableName: string) => {
  const { rows } = await client.query(
    `SELECT EXISTS (
       SELECT 1
       FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name = $1
     ) AS exists`,
    [tableName]
  );

  return Boolean(rows[0]?.exists);
};

const columnExists = async (client: any, tableName: string, columnName: string) => {
  const { rows } = await client.query(
    `SELECT EXISTS (
       SELECT 1
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = $1
         AND column_name = $2
     ) AS exists`,
    [tableName, columnName]
  );

  return Boolean(rows[0]?.exists);
};

const ensureCompany = async (client: any, company: SeedCompany) => {
  const { rows } = await client.query(
    `INSERT INTO companies (name, fantasy_name, cnpj, email, phone, address, contract_data)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (cnpj) DO UPDATE
     SET name = EXCLUDED.name,
         fantasy_name = EXCLUDED.fantasy_name,
         email = EXCLUDED.email,
         phone = EXCLUDED.phone,
         updated_at = NOW()
     RETURNING *`,
    [
      company.name,
      company.fantasyName,
      company.cnpj,
      company.email,
      company.phone,
      JSON.stringify({
        street: 'Endereco de exemplo',
        city: 'Sao Paulo',
        state: 'SP',
        zipCode: '01000-000'
      }),
      JSON.stringify({
        startDate: '2026-01-15',
        endDate: '2026-12-31',
        value: 450000,
        status: 'active'
      })
    ]
  );

  return rows[0];
};

const ensureOrganizationStructures = async (client: any, company: any, companySeed: SeedCompany) => {
  const hasOrganizations = await tableExists(client, 'organizations');
  if (!hasOrganizations) {
    return;
  }

  await client.query(
    `INSERT INTO organizations (id, name, slug, legal_name, cnpj, email, phone, plan, status, settings)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'growth', 'active', $8)
     ON CONFLICT (id) DO UPDATE
     SET name = EXCLUDED.name,
         slug = EXCLUDED.slug,
         legal_name = EXCLUDED.legal_name,
         cnpj = EXCLUDED.cnpj,
         email = EXCLUDED.email,
         phone = EXCLUDED.phone,
         updated_at = NOW()`,
    [
      company.id,
      company.fantasy_name,
      slugify(company.fantasy_name),
      company.name,
      company.cnpj,
      company.email,
      company.phone,
      JSON.stringify({ seeded: true })
    ]
  );

  if (await columnExists(client, 'companies', 'organization_id')) {
    await client.query(
      `UPDATE companies
       SET organization_id = $1,
           segment = COALESCE(segment, $2),
           implanted_system = COALESCE(implanted_system, $3),
           responsible_name = COALESCE(responsible_name, $4),
           status = COALESCE(status, 'active')
       WHERE id = $1`,
      [company.id, companySeed.segment, companySeed.implantedSystem, companySeed.responsibleName]
    );
  }

  if (await tableExists(client, 'clients')) {
    await client.query(
      `INSERT INTO clients (
         organization_id, legacy_company_id, company, cnpj, segment, implanted_system,
         responsible_name, phone, email, status, metadata
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', $10)
       ON CONFLICT (legacy_company_id) DO UPDATE
       SET company = EXCLUDED.company,
           cnpj = EXCLUDED.cnpj,
           segment = EXCLUDED.segment,
           implanted_system = EXCLUDED.implanted_system,
           responsible_name = EXCLUDED.responsible_name,
           phone = EXCLUDED.phone,
           email = EXCLUDED.email,
           updated_at = NOW()`,
      [
        company.id,
        company.id,
        company.fantasy_name,
        company.cnpj,
        companySeed.segment,
        companySeed.implantedSystem,
        companySeed.responsibleName,
        company.phone,
        company.email,
        JSON.stringify({ seeded: true })
      ]
    );
  }
};

const ensureUser = async (client: any, user: SeedUser, companyId: string | null, passwordHash: string) => {
  const { rows } = await client.query(
    `INSERT INTO users (
       name, email, role, avatar, company_id, permissions, is_active, last_login, password, phone, department, birth_date
     )
     VALUES ($1, $2, $3, $4, $5, $6, true, NOW(), $7, $8, $9, $10)
     ON CONFLICT (email) DO UPDATE
     SET name = EXCLUDED.name,
         role = EXCLUDED.role,
         company_id = EXCLUDED.company_id,
         permissions = EXCLUDED.permissions,
         is_active = true,
         last_login = NOW(),
         password = EXCLUDED.password,
         phone = EXCLUDED.phone,
         department = EXCLUDED.department,
         updated_at = NOW()
     RETURNING *`,
    [
      user.name,
      user.email.toLowerCase(),
      user.role,
      null,
      companyId,
      JSON.stringify(user.role === 'admin_saas' ? ['all'] : []),
      passwordHash,
      '(11) 99999-0000',
      user.department || null,
      null
    ]
  );

  return rows[0];
};

const ensureMembership = async (
  client: any,
  organizationId: string,
  userId: string,
  role: 'admin' | 'gestor' | 'consultor' | 'cliente',
  isPrimary = false
) => {
  if (!(await tableExists(client, 'organization_memberships'))) {
    return;
  }

  await client.query(
    `INSERT INTO organization_memberships (organization_id, user_id, role, is_primary, permissions, preferences)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (organization_id, user_id) DO UPDATE
     SET role = EXCLUDED.role,
         is_primary = EXCLUDED.is_primary,
         preferences = EXCLUDED.preferences`,
    [
      organizationId,
      userId,
      role,
      isPrimary,
      JSON.stringify([]),
      JSON.stringify({ seeded: true })
    ]
  );
};

const ensureProject = async (client: any, input: {
  name: string;
  description: string;
  companyId: string;
  managerId: string;
  consultantId: string;
  systemName: string;
}) => {
  const existing = await client.query(
    'SELECT id FROM projects WHERE name = $1 AND company_id = $2 LIMIT 1',
    [input.name, input.companyId]
  );

  if (existing.rows[0]) {
    const { rows } = await client.query(
      `UPDATE projects
       SET description = $1,
           status = 'in_progress',
           progress = 45,
           start_date = $2,
           end_date = $3,
           budget = $4,
           spent = $5,
           manager_id = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [input.description, '2026-03-01', '2026-07-30', 180000, 54000, input.managerId, existing.rows[0].id]
    );

    if (await columnExists(client, 'projects', 'organization_id')) {
      await client.query(
        `UPDATE projects
         SET organization_id = $1,
             client_id = $1,
             system_name = $2,
             forecast_date = end_date,
             consultant_responsible_id = $3,
             updated_at = NOW()
         WHERE id = $4`,
        [input.companyId, input.systemName, input.consultantId, existing.rows[0].id]
      );
    }

    return rows[0];
  }

  const { rows } = await client.query(
    `INSERT INTO projects (
       name, description, company_id, status, progress, start_date, end_date,
       budget, spent, manager_id, phases
     )
     VALUES ($1, $2, $3, 'in_progress', 45, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      input.name,
      input.description,
      input.companyId,
      '2026-03-01',
      '2026-07-30',
      180000,
      54000,
      input.managerId,
      JSON.stringify([
        { id: 'kickoff', name: 'Kickoff', startDate: '2026-03-01', endDate: '2026-03-10' },
        { id: 'config', name: 'Configuracao', startDate: '2026-03-11', endDate: '2026-05-15' },
        { id: 'go-live', name: 'Go Live', startDate: '2026-06-20', endDate: '2026-07-30' }
      ])
    ]
  );

  const project = rows[0];

  await client.query(
    `INSERT INTO project_team (project_id, user_id)
     VALUES ($1, $2), ($1, $3)
     ON CONFLICT (project_id, user_id) DO NOTHING`,
    [project.id, input.managerId, input.consultantId]
  );

  if (await columnExists(client, 'projects', 'organization_id')) {
    await client.query(
      `UPDATE projects
       SET organization_id = $1,
           client_id = $1,
           system_name = $2,
           forecast_date = end_date,
           consultant_responsible_id = $3,
           updated_at = NOW()
       WHERE id = $4`,
      [input.companyId, input.systemName, input.consultantId, project.id]
    );
  }

  return project;
};

const ensureTask = async (client: any, input: {
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  reporterId: string;
  phaseId: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  taskOrder: number;
  estimatedHours: number;
  actualHours: number;
}) => {
  const existing = await client.query(
    'SELECT id FROM tasks WHERE title = $1 AND project_id = $2 LIMIT 1',
    [input.title, input.projectId]
  );

  const values = [
    input.title,
    input.description,
    input.status,
    input.priority,
    input.assigneeId,
    input.reporterId,
    '2026-06-15',
    input.projectId,
    input.phaseId,
    input.taskOrder,
    input.status === 'completed' ? 100 : input.status === 'in_progress' ? 60 : 10,
    JSON.stringify(['implantacao', input.phaseId]),
    input.estimatedHours,
    input.actualHours
  ];

  if (existing.rows[0]) {
    await client.query(
      `UPDATE tasks
       SET description = $2,
           status = $3,
           priority = $4,
           assignee_id = $5,
           reporter_id = $6,
           due_date = $7,
           phase_id = $9,
           task_order = $10,
           progress = $11,
           tags = $12,
           estimated_hours = $13,
           actual_hours = $14,
           updated_at = NOW()
       WHERE id = $15`,
      [...values, existing.rows[0].id]
    );

    if (await columnExists(client, 'tasks', 'organization_id')) {
      await client.query(
        `UPDATE tasks t
         SET organization_id = p.organization_id,
             client_id = p.client_id,
             responsible_user_id = COALESCE(t.assignee_id, t.reporter_id)
         FROM projects p
         WHERE p.id = t.project_id
           AND t.id = $1`,
        [existing.rows[0].id]
      );
    }

    return existing.rows[0].id as string;
  }

  const { rows } = await client.query(
    `INSERT INTO tasks (
       title, description, status, priority, assignee_id, reporter_id, due_date,
       project_id, phase_id, task_order, progress, tags, estimated_hours, actual_hours
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     RETURNING id`,
    values
  );

  if (await columnExists(client, 'tasks', 'organization_id')) {
    await client.query(
      `UPDATE tasks t
       SET organization_id = p.organization_id,
           client_id = p.client_id,
           responsible_user_id = COALESCE(t.assignee_id, t.reporter_id)
       FROM projects p
       WHERE p.id = t.project_id
         AND t.id = $1`,
      [rows[0].id]
    );
  }

  return rows[0].id as string;
};

const ensureRisk = async (client: any, companyId: string, projectId: string, ownerId: string) => {
  const existing = await client.query(
    'SELECT id FROM risks WHERE title = $1 AND project_id = $2 LIMIT 1',
    ['Resistencia do time cliente na virada', projectId]
  );

  if (existing.rows[0]) {
    return;
  }

  await client.query(
    `INSERT INTO risks (
       title, description, level, status, probability, impact, risk_score,
       mitigation, action_plan, owner_id, project_id, company_id
     )
     VALUES ($1, $2, 'medium', 'open', 55, 65, 35.75, $3, $4, $5, $6, $7)`,
    [
      'Resistencia do time cliente na virada',
      'Existe risco de atraso no go-live por baixa adesao dos usuarios chave.',
      'Planejar comunicacao com patrocinador e treinamento adicional.',
      JSON.stringify(['Treinamento extra', 'Acompanhamento diario']),
      ownerId,
      projectId,
      companyId
    ]
  );
};

const ensureTrainingModule = async (client: any, companyId: string, projectId: string, responsibleUserId: string) => {
  const existing = await client.query(
    'SELECT id FROM training_modules WHERE title = $1 AND company_id = $2 LIMIT 1',
    ['Treinamento operacional inicial', companyId]
  );

  if (existing.rows[0]) {
    return;
  }

  await client.query(
    `INSERT INTO training_modules (
       title, module, description, type, content, duration, company_id, project_id,
       is_required, "order", responsible_user_id, participants, start_date, start_time,
       create_task, create_calendar_event, create_visit
     )
     VALUES ($1, $2, $3, $4, $5, 90, $6, $7, true, 1, $8, $9, $10, $11, true, true, false)`,
    [
      'Treinamento operacional inicial',
      'Operacao',
      'Apresentacao dos fluxos principais do sistema implantado.',
      'online',
      'Material introdutorio da implantacao.',
      companyId,
      projectId,
      responsibleUserId,
      JSON.stringify(['Usuarios chave', 'Gestores']),
      '2026-04-15',
      '14:00'
    ]
  );
};

const ensureFeedback = async (client: any, companyId: string, projectId: string, userId: string) => {
  const existing = await client.query(
    'SELECT id FROM feedbacks WHERE title = $1 AND project_id = $2 LIMIT 1',
    ['Kickoff bem estruturado', projectId]
  );

  if (existing.rows[0]) {
    return;
  }

  await client.query(
    `INSERT INTO feedbacks (
       user_id, company_id, project_id, type, rating, title, description, category, status
     )
     VALUES ($1, $2, $3, 'process', 4, $4, $5, 'implantacao', 'open')`,
    [
      userId,
      companyId,
      projectId,
      'Kickoff bem estruturado',
      'O cliente avaliou positivamente a conducao inicial do projeto.'
    ]
  );
};

const ensureNotification = async (client: any, companyId: string, userId: string, projectId: string) => {
  const existing = await client.query(
    'SELECT id FROM notifications WHERE title = $1 AND user_id = $2 LIMIT 1',
    ['Projeto precisa de acompanhamento', userId]
  );

  if (existing.rows[0]) {
    return;
  }

  await client.query(
    `INSERT INTO notifications (user_id, company_id, type, title, message, is_read, action_url)
     VALUES ($1, $2, 'project', $3, $4, false, $5)`,
    [
      userId,
      companyId,
      'Projeto precisa de acompanhamento',
      'Projeto Hospital Santa Maria esta com entregas em andamento nesta semana.',
      `/projects/${projectId}`
    ]
  );
};

const ensureVisit = async (client: any, companyId: string, projectId: string, createdBy: string, assignedTo: string) => {
  const existing = await client.query(
    'SELECT id FROM visits WHERE title = $1 AND project_id = $2 LIMIT 1',
    ['Visita de alinhamento semanal', projectId]
  );

  if (existing.rows[0]) {
    return;
  }

  const { rows } = await client.query(
    `INSERT INTO visits (
       title, description, company_id, project_id, client_name, client_contact, address,
       scheduled_date, duration, status, priority, assigned_to, created_by, notes, checklist, attachments, location
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 90, 'scheduled', 'high', $9, $10, $11, $12, '[]', $13)
     RETURNING id`,
    [
      'Visita de alinhamento semanal',
      'Revisao do cronograma, pendencias e proxima onda de treinamento.',
      companyId,
      projectId,
      'Mariana Souza',
      '(11) 3456-7890',
      'Rua das Flores, 123 - Sao Paulo/SP',
      new Date('2026-04-10T14:00:00.000Z').toISOString(),
      assignedTo,
      createdBy,
      'Levar pauta do go-live e plano de comunicacao.',
      JSON.stringify([
        { id: '1', text: 'Revisar pendencias abertas', completed: false },
        { id: '2', text: 'Validar agenda de treinamento', completed: false }
      ]),
      JSON.stringify({ lat: -23.5505, lng: -46.6333, formatted_address: 'Sao Paulo/SP' })
    ]
  );

  if (await columnExists(client, 'visits', 'organization_id')) {
    await client.query(
      'UPDATE visits SET organization_id = $1 WHERE id = $2',
      [companyId, rows[0].id]
    );
  }
};

async function seedDatabase() {
  console.log('Starting PostgreSQL seed...');

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  await transaction(async (client) => {
    const companyRows: Record<'alpha' | 'beta', any> = {
      alpha: await ensureCompany(client, companiesSeed.alpha),
      beta: await ensureCompany(client, companiesSeed.beta),
    };

    await ensureOrganizationStructures(client, companyRows.alpha, companiesSeed.alpha);
    await ensureOrganizationStructures(client, companyRows.beta, companiesSeed.beta);

    const userRows: Record<string, any> = {};
    const hasUserOrganizationId = await columnExists(client, 'users', 'organization_id');
    const hasUserAccessScope = await columnExists(client, 'users', 'access_scope');

    for (const user of usersSeed) {
      const companyId = user.companyKey ? companyRows[user.companyKey].id : null;
      const savedUser = await ensureUser(client, user, companyId, passwordHash);
      userRows[user.email] = savedUser;

      if (hasUserOrganizationId && hasUserAccessScope) {
        await client.query(
          'UPDATE users SET organization_id = $1, access_scope = COALESCE(access_scope, $2) WHERE id = $3',
          [companyId, user.role === 'client_director' ? 'client' : 'internal', savedUser.id]
        );
      } else if (hasUserOrganizationId) {
        await client.query(
          'UPDATE users SET organization_id = $1 WHERE id = $2',
          [companyId, savedUser.id]
        );
      }
    }

    const alphaManager = userRows['paula.gerente@use.com'];
    const alphaConsultant = userRows['rafael.consultor@use.com'];
    const betaClient = userRows['bianca.cliente@abc.com'];
    const adminUser = userRows['admin@use.com'];

    await ensureMembership(client, companyRows.alpha.id, alphaManager.id, 'gestor', true);
    await ensureMembership(client, companyRows.alpha.id, alphaConsultant.id, 'consultor');
    await ensureMembership(client, companyRows.alpha.id, adminUser.id, 'admin');
    await ensureMembership(client, companyRows.beta.id, betaClient.id, 'cliente', true);
    await ensureMembership(client, companyRows.beta.id, adminUser.id, 'admin');

    const alphaProject = await ensureProject(client, {
      name: 'Implantacao ERP Hospital Santa Maria',
      description: 'Projeto principal de implantacao, treinamento e acompanhamento de go-live.',
      companyId: companyRows.alpha.id,
      managerId: alphaManager.id,
      consultantId: alphaConsultant.id,
      systemName: companiesSeed.alpha.implantedSystem
    });

    const betaProject = await ensureProject(client, {
      name: 'Implantacao ERP ABC Industria',
      description: 'Projeto de implantacao industrial com foco em producao e controladoria.',
      companyId: companyRows.beta.id,
      managerId: adminUser.id,
      consultantId: betaClient.id,
      systemName: companiesSeed.beta.implantedSystem
    });

    await ensureTask(client, {
      title: 'Mapear processo de faturamento',
      description: 'Levantar regras atuais e alinhar parametrizacao do modulo financeiro.',
      projectId: alphaProject.id,
      assigneeId: alphaConsultant.id,
      reporterId: alphaManager.id,
      phaseId: 'kickoff',
      status: 'in_progress',
      priority: 'high',
      taskOrder: 1,
      estimatedHours: 12,
      actualHours: 6
    });

    await ensureTask(client, {
      title: 'Preparar base de treinamento',
      description: 'Criar ambiente com massa de dados para treinamento operacional.',
      projectId: alphaProject.id,
      assigneeId: alphaConsultant.id,
      reporterId: alphaManager.id,
      phaseId: 'config',
      status: 'pending',
      priority: 'medium',
      taskOrder: 2,
      estimatedHours: 8,
      actualHours: 0
    });

    await ensureTask(client, {
      title: 'Validar estrutura fiscal',
      description: 'Revisar regras tributarias antes da virada assistida.',
      projectId: betaProject.id,
      assigneeId: adminUser.id,
      reporterId: betaClient.id,
      phaseId: 'config',
      status: 'pending',
      priority: 'high',
      taskOrder: 1,
      estimatedHours: 10,
      actualHours: 0
    });

    await ensureRisk(client, companyRows.alpha.id, alphaProject.id, alphaManager.id);
    await ensureTrainingModule(client, companyRows.alpha.id, alphaProject.id, alphaConsultant.id);
    await ensureFeedback(client, companyRows.alpha.id, alphaProject.id, alphaManager.id);
    await ensureNotification(client, companyRows.alpha.id, alphaManager.id, alphaProject.id);
    await ensureVisit(client, companyRows.alpha.id, alphaProject.id, alphaManager.id, alphaConsultant.id);
  });

  console.log('Seed completed successfully.');
  console.log(`Default password for seeded users: ${PASSWORD}`);
}

void seedDatabase().catch((error) => {
  console.error('Error seeding PostgreSQL:', error);
  process.exit(1);
});
