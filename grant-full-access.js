import 'dotenv/config';
import { Client } from 'pg';
import crypto from 'crypto';
import bcrypt from 'bcrypt';

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5440),
  database: process.env.DB_NAME || 'implantacao',
  user: process.env.DB_USER || 'implantacao',
  password: process.env.DB_PASSWORD
});

if (!process.env.DB_PASSWORD && !process.env.DATABASE_URL) {
  throw new Error('DB_PASSWORD ou DATABASE_URL nao configurado.');
}

const TARGET_USER = {
  email: 'etcsuporte889@gmail.com',
  name: 'Claudinei da Silva',
  password: process.env.SUPERADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD,
};

if (!TARGET_USER.password) {
  throw new Error('SUPERADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD nao configurado.');
}

const PLATFORM_PERMISSIONS = [
  'organization:view',
  'organization:update',
  'dashboard:view',
  'dashboard:update',
  'clients:view',
  'clients:create',
  'clients:update',
  'clients:delete',
  'methodologies:view',
  'methodologies:create',
  'methodologies:update',
  'methodologies:delete',
  'templates:view',
  'templates:create',
  'templates:update',
  'templates:delete',
  'projects:view',
  'projects:create',
  'projects:update',
  'projects:delete',
  'projects:promote',
  'appointments:view',
  'appointments:create',
  'appointments:update',
  'appointments:delete',
  'notifications:view',
  'notifications:update',
  'documents:view',
  'documents:create',
  'documents:update',
  'documents:delete',
  'time_logs:view',
  'time_logs:create',
  'time_logs:update',
  'time_logs:delete',
  'portal:view',
  'portal:update',
  'tasks:view',
  'users:view',
  'users:create',
  'users:update',
  'users:delete',
];

async function tableExists(tableName) {
  const result = await client.query(
    `SELECT EXISTS (
       SELECT 1
       FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name = $1
     ) AS exists`,
    [tableName]
  );

  return Boolean(result.rows[0]?.exists);
}

async function columnExists(tableName, columnName) {
  const result = await client.query(
    `SELECT EXISTS (
       SELECT 1
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = $1
         AND column_name = $2
     ) AS exists`,
    [tableName, columnName]
  );

  return Boolean(result.rows[0]?.exists);
}

async function ensureRbacStructures() {
  await client.query(`
    CREATE TABLE IF NOT EXISTS roles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL UNIQUE,
      tenant_id uuid NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  await client.query(`
    CREATE TABLE IF NOT EXISTS permissions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  await client.query(`
    CREATE TABLE IF NOT EXISTS role_permissions (
      role_id uuid REFERENCES roles(id) ON DELETE CASCADE,
      permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE,
      PRIMARY KEY (role_id, permission_id)
    )
  `);

  await client.query(`
    CREATE TABLE IF NOT EXISTS user_roles (
      user_id uuid REFERENCES users(id) ON DELETE CASCADE,
      role_id uuid REFERENCES roles(id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, role_id)
    )
  `);

  for (const permissionName of PLATFORM_PERMISSIONS) {
    await client.query(
      `INSERT INTO permissions (name)
       VALUES ($1)
       ON CONFLICT (name) DO NOTHING`,
      [permissionName]
    );
  }

  await client.query(
    `INSERT INTO roles (name)
     VALUES ('super_admin')
     ON CONFLICT (name) DO NOTHING`
  );

  await client.query(`
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT r.id, p.id
    FROM roles r
    CROSS JOIN permissions p
    WHERE r.name = 'super_admin'
    ON CONFLICT DO NOTHING
  `);
}

async function ensureTargetUser(allPermissionsJson) {
  const hasOrganizationId = await columnExists('users', 'organization_id');
  const selectFields = hasOrganizationId
    ? 'id, organization_id'
    : 'id';

  let userResult = await client.query(
    `SELECT ${selectFields}
     FROM users
     WHERE lower(email) = lower($1)
     LIMIT 1`,
    [TARGET_USER.email]
  );

  if (userResult.rows[0]) {
    const setClauses = [
      `name = $1`,
      `role = 'admin_saas'`,
      `permissions = $2::jsonb`,
      `is_active = true`,
      `updated_at = NOW()`,
    ];
    const values = [TARGET_USER.name, allPermissionsJson];

    if (await columnExists('users', 'password')) {
      const passwordHash = await bcrypt.hash(TARGET_USER.password, 10);
      values.push(passwordHash);
      setClauses.push(`password = $${values.length}`);
    }

    values.push(userResult.rows[0].id);
    await client.query(
      `UPDATE users
       SET ${setClauses.join(', ')}
       WHERE id = $${values.length}`,
      values
    );

    return {
      id: userResult.rows[0].id,
      organizationId: hasOrganizationId ? userResult.rows[0].organization_id ?? null : null,
      created: false,
    };
  }

  const passwordHash = await bcrypt.hash(TARGET_USER.password, 10);
  const insertColumns = ['name', 'email', 'password', 'role', 'permissions', 'company_id', 'is_active'];
  const insertValues = [
    TARGET_USER.name,
    TARGET_USER.email,
    passwordHash,
    'admin_saas',
    allPermissionsJson,
    null,
    true,
  ];

  const placeholders = insertValues.map((_, index) => `$${index + 1}`);

  userResult = await client.query(
    `INSERT INTO users (${insertColumns.join(', ')})
     VALUES (${placeholders.join(', ')})
     RETURNING id`,
    insertValues
  );

  return {
    id: userResult.rows[0].id,
    organizationId: null,
    created: true,
  };
}

async function ensureOrganizations() {
  const organizationsTableExists = await tableExists('organizations');
  if (!organizationsTableExists) {
    throw new Error('Table "organizations" does not exist in this database.');
  }

  const result = await client.query(
    `SELECT id, name, slug
     FROM organizations
     ORDER BY created_at ASC NULLS LAST, name ASC`
  );

  if (result.rows.length > 0) {
    return result.rows;
  }

  const organizationId = crypto.randomUUID();
  const created = await client.query(
    `INSERT INTO organizations (id, name, slug, plan, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, slug`,
    [organizationId, 'Default Organization', 'default-org', 'enterprise', 'active']
  );

  return created.rows;
}

async function ensureMemberships(userId, primaryOrganizationId) {
  if (!(await tableExists('organization_memberships'))) {
    throw new Error('Table "organization_memberships" does not exist in this database.');
  }

  const organizations = await ensureOrganizations();

  for (const organization of organizations) {
    const membership = await client.query(
      `SELECT id
       FROM organization_memberships
       WHERE organization_id = $1
         AND user_id = $2
       LIMIT 1`,
      [organization.id, userId]
    );

    if (!membership.rows[0]) {
      await client.query(
        `INSERT INTO organization_memberships (id, organization_id, user_id, role, is_primary)
         VALUES ($1, $2, $3, 'admin', $4)`,
        [crypto.randomUUID(), organization.id, userId, organization.id === primaryOrganizationId]
      );
      continue;
    }

    await client.query(
      `UPDATE organization_memberships
       SET role = 'admin',
           is_primary = $3
       WHERE organization_id = $1
         AND user_id = $2`,
      [organization.id, userId, organization.id === primaryOrganizationId]
    );
  }

  return organizations;
}

async function setActiveOrganization(userId, organizationId) {
  if (!(await columnExists('users', 'organization_id'))) {
    return;
  }

  await client.query(
    `UPDATE users
     SET organization_id = $2,
         updated_at = NOW()
     WHERE id = $1`,
    [userId, organizationId]
  );
}

async function assignSuperAdminRole(userId) {
  await client.query(
    `INSERT INTO user_roles (user_id, role_id)
     SELECT $1, id
     FROM roles
     WHERE name = 'super_admin'
     ON CONFLICT DO NOTHING`,
    [userId]
  );
}

async function grantFullAccess() {
  try {
    await client.connect();
    console.log('✅ Connected to DB');

    await ensureRbacStructures();
    console.log('✅ RBAC structures ready');

    const dbPermissions = await client.query('SELECT name FROM permissions');
    const allPermissions = Array.from(
      new Set([
        'all',
        '*',
        ...PLATFORM_PERMISSIONS,
        ...dbPermissions.rows.map((row) => row.name),
      ])
    ).sort();
    const allPermissionsJson = JSON.stringify(allPermissions);

    const user = await ensureTargetUser(allPermissionsJson);
    console.log(user.created ? '✅ User created and activated' : '✅ User updated and activated');

    const organizations = await ensureOrganizations();
    const primaryOrganizationId = user.organizationId && organizations.some((org) => org.id === user.organizationId)
      ? user.organizationId
      : organizations[0].id;

    await ensureMemberships(user.id, primaryOrganizationId);
    await setActiveOrganization(user.id, primaryOrganizationId);
    await assignSuperAdminRole(user.id);

    const verify = await client.query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.role,
         u.organization_id,
         u.permissions,
         u.is_active,
         ARRAY_REMOVE(ARRAY_AGG(DISTINCT r.name), NULL) AS rbac_roles,
         JSON_AGG(
           DISTINCT JSONB_BUILD_OBJECT(
             'organizationId', om.organization_id,
             'role', om.role,
             'isPrimary', om.is_primary
           )
         ) FILTER (WHERE om.id IS NOT NULL) AS memberships
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       LEFT JOIN organization_memberships om ON om.user_id = u.id
       WHERE u.id = $1
       GROUP BY u.id`,
      [user.id]
    );

    console.log('✅ VERIFICATION:', JSON.stringify(verify.rows[0], null, 2));
    console.log(`🎉 Full access granted to ${TARGET_USER.email}. Logout/login at http://localhost:5175`);
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.end();
  }
}

grantFullAccess();

