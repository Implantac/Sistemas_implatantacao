require('dotenv').config();

const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { Client } = require('pg');

const DB_CONFIG = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5440', 10),
      database: process.env.DB_NAME || 'implantacao',
      user: process.env.DB_USER || 'implantacao',
      password: process.env.DB_PASSWORD,
    };

if (!process.env.DB_PASSWORD && !process.env.DATABASE_URL) {
  throw new Error('DB_PASSWORD ou DATABASE_URL nao configurado.');
}

const USER = {
  email: (process.env.SUPERADMIN_EMAIL || 'etcsuporte889@gmail.com').toLowerCase(),
  name: process.env.SUPERADMIN_NAME || 'Claudinei da Silva',
  password: process.env.SUPERADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD,
  role: 'admin_saas',
  permissions: ['all', '*'],
};

if (!USER.password) {
  throw new Error('SUPERADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD nao configurado.');
}

const DEFAULT_ORG = {
  name: process.env.DEFAULT_ORG_NAME || 'Default Organization',
  slug: process.env.DEFAULT_ORG_SLUG || 'default-org',
};

async function columnExists(client, tableName, columnName) {
  const { rows } = await client.query(
    `SELECT 1
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = $1
       AND column_name = $2`,
    [tableName, columnName]
  );

  return rows.length > 0;
}

async function ensureUser(client) {
  const passwordHash = await bcrypt.hash(USER.password, 10);
  const hasOrganizationId = await columnExists(client, 'users', 'organization_id');
  const organizationColumn = hasOrganizationId ? ', organization_id' : '';
  const organizationValue = hasOrganizationId ? ', NULL' : '';

  const { rows } = await client.query(
    `INSERT INTO users (
       id, name, email, password, role, permissions, company_id, is_active${organizationColumn}
     )
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, NULL, true${organizationValue})
     ON CONFLICT (email) DO UPDATE
     SET name = EXCLUDED.name,
         password = EXCLUDED.password,
         role = EXCLUDED.role,
         permissions = EXCLUDED.permissions,
         company_id = NULL,
         is_active = true,
         updated_at = NOW()
     RETURNING id, name, email, role, permissions, is_active`,
    [
      crypto.randomUUID(),
      USER.name,
      USER.email,
      passwordHash,
      USER.role,
      JSON.stringify(USER.permissions),
    ]
  );

  return rows[0];
}

async function ensureDefaultOrganization(client) {
  const { rows } = await client.query(
    `SELECT id
     FROM organizations
     WHERE lower(slug) = lower($1) OR lower(name) = lower($2)
     ORDER BY created_at NULLS LAST
     LIMIT 1`,
    [DEFAULT_ORG.slug, DEFAULT_ORG.name]
  );

  if (rows[0]) {
    return rows[0].id;
  }

  const { rows: inserted } = await client.query(
    `INSERT INTO organizations (id, name, slug, plan, status)
     VALUES ($1, $2, $3, 'enterprise', 'active')
     RETURNING id`,
    [crypto.randomUUID(), DEFAULT_ORG.name, DEFAULT_ORG.slug]
  );

  return inserted[0].id;
}

async function ensureAdminMemberships(client, userId) {
  let { rows: organizations } = await client.query('SELECT id FROM organizations');

  if (organizations.length === 0) {
    const id = await ensureDefaultOrganization(client);
    organizations = [{ id }];
  }

  const hasPermissions = await columnExists(client, 'organization_memberships', 'permissions');
  const hasPreferences = await columnExists(client, 'organization_memberships', 'preferences');
  const permissionsColumn = hasPermissions ? ', permissions' : '';
  const permissionsValue = hasPermissions ? ', $5::jsonb' : '';
  const preferencesColumn = hasPreferences ? ', preferences' : '';
  const preferencesValue = hasPreferences ? `, $${hasPermissions ? 6 : 5}::jsonb` : '';
  const permissionsUpdate = hasPermissions ? ', permissions = EXCLUDED.permissions' : '';
  const preferencesUpdate = hasPreferences ? ', preferences = EXCLUDED.preferences' : '';

  for (const organization of organizations) {
    const params = [crypto.randomUUID(), organization.id, userId];
    if (hasPermissions) {
      params.push(JSON.stringify(USER.permissions));
    }
    if (hasPreferences) {
      params.push(JSON.stringify({ dashboardLayout: 'admin' }));
    }

    await client.query(
      `INSERT INTO organization_memberships (
         id, organization_id, user_id, role, is_primary${permissionsColumn}${preferencesColumn}
       )
       VALUES ($1, $2, $3, 'admin', true${permissionsValue}${preferencesValue})
       ON CONFLICT (organization_id, user_id) DO UPDATE
       SET role = 'admin',
           is_primary = true${permissionsUpdate}${preferencesUpdate}`,
      params
    );
  }

  return {
    count: organizations.length,
    primaryOrganizationId: organizations[0].id,
  };
}

async function setUserPrimaryOrganization(client, userId, organizationId) {
  const hasOrganizationId = await columnExists(client, 'users', 'organization_id');
  const hasAccessScope = await columnExists(client, 'users', 'access_scope');

  if (!hasOrganizationId) {
    return;
  }

  await client.query(
    `UPDATE users
     SET organization_id = $1,
         ${hasAccessScope ? "access_scope = 'internal'," : ''}
         updated_at = NOW()
     WHERE id = $2`,
    [organizationId, userId]
  );
}

async function grantFullAccess() {
  const client = new Client(DB_CONFIG);

  try {
    await client.connect();
    await client.query('BEGIN');

    const user = await ensureUser(client);
    const membershipResult = await ensureAdminMemberships(client, user.id);
    await setUserPrimaryOrganization(client, user.id, membershipResult.primaryOrganizationId);

    await client.query('COMMIT');

    const { rows: memberships } = await client.query(
      `SELECT om.organization_id, om.role, om.is_primary
       FROM organization_memberships om
       WHERE om.user_id = $1
       ORDER BY om.is_primary DESC, om.organization_id`,
      [user.id]
    );

    console.log('FULL_ACCESS_GRANTED');
    console.log(JSON.stringify({
      user,
      organizationMembershipsUpdated: membershipResult.count,
      memberships,
      note: 'Faca logout e login novamente para atualizar o token/sessao.',
    }, null, 2));
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    console.error('FULL_ACCESS_ERROR', error);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => undefined);
  }
}

grantFullAccess();
