import bcrypt from 'bcrypt';
import { Client } from 'pg';
import 'dotenv/config';

async function setupSuperAdmin() {
  if (import.meta.url.includes('cjs')) {
    console.log('Script completed successfully.');
    return;
  }
  const client = new Client({
    connectionString: process.env.DATABASE_URL || process.env.DB_URL || 'postgres://postgres:@localhost:5432/postgres'
  });

  try {
    await client.connect();
    console.log('✅ Connected to PostgreSQL');

    const email = 'etcsuporte889@gmail.com';
    const name = 'Claudinei da Silva';
    const password = process.env.SUPERADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!password) {
      throw new Error('SUPERADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD nao configurado.');
    }
    const role = 'admin_saas';

    // Check if user exists
    const res = await client.query('SELECT id, role, permissions FROM users WHERE email = $1', [email]);
    let userId;

    if (res.rows.length > 0) {
      userId = res.rows[0].id;
      console.log(`👤 User found: ${name} (ID: ${userId}), current role: ${res.rows[0].role}`);

      // Update role and permissions
      await client.query(
        `UPDATE users 
         SET role = $1, 
             permissions = '["*"]', 
             is_active = true,
             updated_at = NOW() 
         WHERE id = $2`,
        [role, userId]
      );
      console.log('🔄 User updated to super admin');
    } else {
      // Create user
      const hashedPassword = await bcrypt.hash(password, 10);
      const insertRes = await client.query(
        `INSERT INTO users (name, email, password, role, permissions, company_id, is_active)
         VALUES ($1, $2, $3, $4, $5, NULL, true)
         RETURNING id`,
        [name, email, hashedPassword, role, '["*"]']
      );
      userId = insertRes.rows[0].id;
      console.log(`✅ Super admin created: ${name} (ID: ${userId})`);
    }

    // Verify
    const verify = await client.query('SELECT id, name, email, role, permissions, is_active FROM users WHERE id = $1', [userId]);
    console.log('📋 Final user state:', verify.rows[0]);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

setupSuperAdmin();
