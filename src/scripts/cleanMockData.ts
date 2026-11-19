import 'dotenv/config';
import { query } from '../lib/database';

const ADMIN_EMAIL = 'etcsuporte889@gmail.com';
const ADMIN_NAME = 'Claudinei da Silva';

async function tableExists(tableName: string): Promise<boolean> {
  const { rows } = await query(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = $1
     ) AS exists`,
    [tableName]
  );
  return Boolean(rows[0]?.exists);
}

async function cleanMockData() {
  const adminPassword = process.env.ADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD;
  console.log('Iniciando limpeza de dados mock...');

  // 1. Obter ID do admin principal
  const adminResult = await query('SELECT id FROM users WHERE email = $1', [ADMIN_EMAIL]);
  let adminId = adminResult.rows[0]?.id;

  if (!adminId) {
    if (!adminPassword) {
      throw new Error('Defina ADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD para criar o admin.');
    }
    console.warn('Usuario admin nao encontrado. Criando...');
    const bcrypt = await import('bcrypt');
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const newAdmin = await query(
      `INSERT INTO users (name, email, role, avatar, company_id, permissions, is_active, last_login, password, phone, department, birth_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING id`,
      [
        ADMIN_NAME, ADMIN_EMAIL, 'admin_saas', null, null,
        JSON.stringify(['all']), true, new Date().toISOString(),
        hashedPassword, null, null, null,
      ]
    );
    adminId = newAdmin.rows[0].id;
    console.log('Admin criado com ID:', adminId);
  } else {
    await query(
      `UPDATE users SET name = $1, role = 'admin_saas', permissions = $2, is_active = true, company_id = NULL, updated_at = NOW() WHERE id = $3`,
      [ADMIN_NAME, JSON.stringify(['all']), adminId]
    );
    console.log('Admin atualizado:', ADMIN_EMAIL, 'ID:', adminId);
  }

  // 2. Desativar todos os outros usuarios
  await query(
    `UPDATE users SET is_active = false, updated_at = NOW() WHERE email != $1`,
    [ADMIN_EMAIL]
  );
  console.log('Usuarios mock desativados.');

  // 3. Limpar tabelas com TRUNCATE CASCADE
  const tablesToClean = [
    'visit_attachments', 'visit_history', 'audit_logs', 'events',
    'project_team', 'project_documents', 'project_phases', 'project_checklists',
    'project_trainings', 'project_comments', 'time_logs', 'appointments',
    'automation_rules', 'automation_logs', 'micro_automation_logs',
    'implementation_templates', 'implementation_methodologies', 'methodology_phases',
    'organization_invitations', 'organization_memberships',
    'clients', 'organizations', 'companies',
    'tasks', 'projects', 'risks', 'training_modules', 'training_progress',
    'feedbacks', 'notifications', 'messages', 'visits',
  ];

  for (const table of tablesToClean) {
    try {
      if (await tableExists(table)) {
        await query(`TRUNCATE TABLE ${table} CASCADE`);
        console.log(`Tabela ${table} truncada.`);
      } else {
        console.log(`Tabela ${table} nao existe, ignorando.`);
      }
    } catch (err: any) {
      console.warn(`Erro ao truncar ${table}:`, err.message);
    }
  }

  // 4. Resetar sequencias
  const sequencesToReset = [
    'companies_id_seq', 'users_id_seq', 'projects_id_seq', 'tasks_id_seq',
    'risks_id_seq', 'training_modules_id_seq', 'feedbacks_id_seq',
    'notifications_id_seq', 'messages_id_seq', 'visits_id_seq',
  ];

  for (const seq of sequencesToReset) {
    try {
      await query(`ALTER SEQUENCE IF EXISTS ${seq} RESTART WITH 1`);
    } catch {
      // ignorar
    }
  }

  console.log('\n✅ Limpeza concluida!');
  console.log('Apenas o usuario admin permanece ativo:');
  console.log('  Nome:', ADMIN_NAME);
  console.log('  Email:', ADMIN_EMAIL);
  console.log('  Senha: valor configurado em ADMIN_PASSWORD/BOOTSTRAP_ADMIN_PASSWORD');
  console.log('\nO sistema esta pronto para receber dados reais.');
}

void cleanMockData().catch((error) => {
  console.error('Erro na limpeza:', error);
  process.exit(1);
});

