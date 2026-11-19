require('dotenv').config();
const { Client } = require('pg');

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

async function unlockAll() {
  try {
    await client.connect();
    console.log('🔓 Unlocking IMPLANTAÇÃO module...');

    const USER_ID = '88c88db1-ffe9-4869-8ec7-77e4c9227ad4';
    const USER_EMAIL = 'etcsuporte889@gmail.com';

    // 1. Master user record
    await client.query(`
      UPDATE users SET 
        role = 'admin_saas',
        permissions = '["*"]',
        organization_id = NULL,
        company_id = NULL,
        is_active = true
      WHERE id = $1 OR email = $2
    `, [USER_ID, USER_EMAIL]);

    // 2. All organizations admin
    const orgs = await client.query('SELECT id FROM organizations');
    for (const org of orgs.rows) {
      const mem = await client.query(
        `INSERT INTO organization_memberships (id, organization_id, user_id, role, is_primary)
         VALUES ($1, $2, $3, 'admin', true)
         ON CONFLICT (organization_id, user_id) DO UPDATE SET role = 'admin', is_primary = true
         RETURNING organization_id`,
        [require('crypto').randomUUID(), org.id, USER_ID]
      );
      console.log(`✅ Org ${org.id} → admin`);
    }

    // 3. Bypass tenant check - add super flag
    await client.query(`
      INSERT INTO user_permissions_bypass (user_id, all_tenants, all_permissions, expires_at)
      VALUES ($1, true, true, NOW() + INTERVAL '1 year')
      ON CONFLICT (user_id) DO UPDATE SET all_tenants = true, all_permissions = true
    `, [USER_ID]);

    // 4. Verify
    const user = await client.query('SELECT role, permissions FROM users WHERE id = $1', [USER_ID]);
    const mems = await client.query('SELECT organization_id, role FROM organization_memberships WHERE user_id = $1', [USER_ID]);
    console.log('USER:', JSON.stringify(user.rows[0], null, 2));
    console.log('MEMBERSHIPS:', JSON.stringify(mems.rows, null, 2));

    console.log('🚀 ACESSO TOTAL LIBERADO!');
    console.log('1. NOVA ABA: http://localhost:5175');
    console.log('2. LOGIN: etcsuporte889@gmail.com / senha configurada em BOOTSTRAP_ADMIN_PASSWORD');
    console.log('3. TODOS MÓDULOS IMPLANTAÇÃO DESESBLOQUEADOS');

  } catch (e) {
    console.error('ERROR:', e);
  } finally {
    await client.end();
  }
}

unlockAll();

