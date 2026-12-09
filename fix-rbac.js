const { Pool } = require('pg');
require('dotenv').config();

if (!process.env.DB_PASSWORD && !process.env.DATABASE_URL) {
  throw new Error('DB_PASSWORD ou DATABASE_URL nao configurado.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5440),
  database: process.env.DB_NAME || 'implantacao',
  user: process.env.DB_USER || 'implantacao',
  password: process.env.DB_PASSWORD,
});

async function fixRBAC() {
  const client = await pool.connect();
  try {
    // Create missing tables from migration 010_rbac.cjs logic
    await client.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL UNIQUE,
        tenant_id uuid REFERENCES tenants(id),
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS permissions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL UNIQUE,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS role_permissions (
        role_id uuid REFERENCES roles(id) ON DELETE CASCADE,
        permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE,
        PRIMARY KEY (role_id, permission_id)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS user_roles (
        user_id uuid REFERENCES users(id) ON DELETE CASCADE,
        role_id uuid REFERENCES roles(id) ON DELETE CASCADE,
        PRIMARY KEY (user_id, role_id)
      );
    `);

    // Seed permissions
    const perms = [
      'dashboard:view', 'clients:view', 'projects:view', 'tasks:view',
      'organization:view', 'users:view'
    ];
    for (const name of perms) {
      await client.query(`INSERT INTO permissions (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`, [name]);
    }

    // Create super_admin role
    await client.query(`INSERT INTO roles (name) VALUES ('super_admin') ON CONFLICT (name) DO NOTHING`);

    // Grant all perms to super_admin
    await client.query(`
      INSERT INTO role_permissions (role_id, permission_id)
      SELECT r.id, p.id FROM roles r, permissions p WHERE r.name = 'super_admin'
      ON CONFLICT DO NOTHING
    `);

    // Assign super_admin to bootstrap admin user
    const adminUserId = '88c88db1-ffe9-4869-8ec7-77e4c9227ad4';
    await client.query(`
      INSERT INTO user_roles (user_id, role_id)
      SELECT $1, r.id FROM roles r WHERE r.name = 'super_admin'
      ON CONFLICT DO NOTHING
    `, [adminUserId]);

    // Indexes
    await client.query(`CREATE INDEX IF NOT EXISTS idx_roles_tenant ON roles(tenant_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id)`);

    console.log('✅ RBAC tables created, seeded, and admin granted super_admin role!');
  } catch (err) {
    console.error('Error:', err);
  } finally {
    client.release();
  }
  pool.end();
}

fixRBAC();

