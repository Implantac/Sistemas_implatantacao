import 'dotenv/config';
import { readFile } from 'fs/promises';
import path from 'path';
import bcrypt from 'bcrypt';
import { Client } from 'pg';
import { randomBytes } from 'crypto';

type SqlFileDefinition = {
  path: string;
  label: string;
  structuralOnly?: boolean;
};

const DEFAULT_DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5440', 10),
  database: process.env.DB_NAME || 'implantacao',
  user: process.env.DB_USER || 'implantacao',
  password: process.env.DB_PASSWORD,
  ssl: false,
};

const generatedAdminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD ? null : randomBytes(18).toString('base64url');

const DEFAULT_ADMIN = {
  name: process.env.BOOTSTRAP_ADMIN_NAME || 'Claudinei da Silva',
  email: (process.env.BOOTSTRAP_ADMIN_EMAIL || 'etcsuporte889@gmail.com').toLowerCase(),
  password: process.env.BOOTSTRAP_ADMIN_PASSWORD || generatedAdminPassword,
  role: process.env.BOOTSTRAP_ADMIN_ROLE || 'admin_saas',
};

const sqlFiles: SqlFileDefinition[] = [
  { path: 'database_setup.sql', label: 'Schema base' },
  {
    path: 'supabase/migrations/20260313130000_expand_implementation_platform.sql',
    label: 'Estrutura multi-tenant',
    structuralOnly: true,
  },
  {
    path: 'supabase/migrations/20260313143000_add_project_phase_collaboration.sql',
    label: 'Colaboracao por fase',
    structuralOnly: true,
  },
  {
    path: 'supabase/migrations/20260314091500_add_organization_invitations.sql',
    label: 'Convites de organizacao',
  },
  {
    path: 'supabase/migrations/20260315110000_add_client_portal_comments.sql',
    label: 'Comentarios do portal do cliente',
    structuralOnly: true,
  },
];

const splitSqlStatements = (sql: string): string[] =>
  sql
    .split(/;\s*(?:\r?\n)/)
    .map((statement) => statement.trim())
    .filter(Boolean);

const stripPolicies = (sql: string): string => {
  const policyIndex = sql.search(/^\s*CREATE POLICY\b/m);
  if (policyIndex === -1) {
    return sql;
  }

  return sql.slice(0, policyIndex);
};

const applySqlFile = async (client: Client, definition: SqlFileDefinition) => {
  const absolutePath = path.resolve(process.cwd(), definition.path);
  const rawSql = await readFile(absolutePath, 'utf8');
  const sql = definition.structuralOnly ? stripPolicies(rawSql) : rawSql;
  const statements = splitSqlStatements(sql);

  for (const statement of statements) {
    await client.query(statement);
  }

  return statements.length;
};

const ensureDefaultAdminUser = async (client: Client) => {
  if (!DEFAULT_ADMIN.password) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD nao definido e senha temporaria nao foi gerada.');
  }

  const passwordHash = await bcrypt.hash(DEFAULT_ADMIN.password, 10);

  await client.query(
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
         birth_date = EXCLUDED.birth_date,
         updated_at = NOW()`,
    [
      DEFAULT_ADMIN.name,
      DEFAULT_ADMIN.email,
      DEFAULT_ADMIN.role,
      null,
      null,
      JSON.stringify(['all']),
      passwordHash,
      null,
      'Administracao',
      null,
    ]
  );

  const { rows } = await client.query(
    `SELECT id, name, email, role, permissions, is_active
     FROM users
     WHERE lower(email) = lower($1)
     LIMIT 1`,
    [DEFAULT_ADMIN.email]
  );

  return rows[0];
};

const bootstrap = async () => {
  if (!DEFAULT_DB_CONFIG.password) {
    throw new Error('DB_PASSWORD nao configurado. Defina a variavel antes do bootstrap.');
  }

  const client = new Client(DEFAULT_DB_CONFIG);
  await client.connect();

  try {
    await client.query('BEGIN');

    for (const sqlFile of sqlFiles) {
      const statementCount = await applySqlFile(client, sqlFile);
      console.log(`[bootstrap] ${sqlFile.label}: ${statementCount} instrucoes aplicadas`);
    }

    const adminUser = await ensureDefaultAdminUser(client);

    await client.query('COMMIT');

    console.log('[bootstrap] Banco local pronto.');
    console.log(
      JSON.stringify(
        {
          database: {
            host: DEFAULT_DB_CONFIG.host,
            port: DEFAULT_DB_CONFIG.port,
            name: DEFAULT_DB_CONFIG.database,
            user: DEFAULT_DB_CONFIG.user,
          },
          adminUser,
          generatedAdminPassword: generatedAdminPassword || undefined,
        },
        null,
        2
      )
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
};

void bootstrap().catch((error) => {
  console.error('[bootstrap] Falha ao preparar o banco local:', error);
  process.exit(1);
});
