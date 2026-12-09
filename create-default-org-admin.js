import 'dotenv/config';
import { Client } from 'pg';
import crypto from 'crypto';

const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5440', 10),
  database: process.env.DB_NAME || 'implantacao',
  user: process.env.DB_USER || 'implantacao',
  password: process.env.DB_PASSWORD
});

if (!process.env.DB_PASSWORD) {
  throw new Error('DB_PASSWORD nao configurado.');
}

async function setupDefaultOrgAndAdmin() {
  const USER_ID = '88c88db1-ffe9-4869-8ec7-77e4c9227ad4'; // Claudinei
  const USER_EMAIL = 'etcsuporte889@gmail.com';
  const ADMIN_ROLE = 'admin';

  try {
    await client.connect();
    console.log('✅ Connected');

    // 1. Create default organization if not exists
    const orgId = crypto.randomUUID();
    const orgCheck = await client.query('SELECT id FROM organizations WHERE name = $1', ['Default Organization']);
    let org = orgCheck.rows[0];
    if (!org) {
      const result = await client.query(`
        INSERT INTO organizations (id, name, slug, plan, status) 
        VALUES ($1, $2, $3, $4, $5) RETURNING *
      `, [orgId, 'Default Organization', 'default-org', 'enterprise', 'active']);
      org = result.rows[0];
      console.log('✅ Created default org:', orgId);
    } else {
      console.log('ℹ️ Default org exists:', org.id);
      org = org;
    }

    // 2. Add admin membership
    const membershipId = crypto.randomUUID();
    const existingMembership = await client.query(
      'SELECT id FROM organization_memberships WHERE organization_id = $1 AND user_id = $2',
      [org.id, USER_ID]
    );
    
    if (existingMembership.rows.length === 0) {
      await client.query(`
        INSERT INTO organization_memberships (id, organization_id, user_id, role, is_primary)
        VALUES ($1, $2, $3, $4, $5)
      `, [membershipId, org.id, USER_ID, ADMIN_ROLE, true]);
      console.log('✅ Added admin membership');
    } else {
      await client.query(`
        UPDATE organization_memberships 
        SET role = $1, is_primary = true
        WHERE organization_id = $2 AND user_id = $3
      `, [ADMIN_ROLE, org.id, USER_ID]);
      console.log('✅ Updated existing membership to admin');
    }

    // 3. Verify
    const verify = await client.query(`
      SELECT om.*, o.name as org_name, u.email 
      FROM organization_memberships om 
      JOIN organizations o ON om.organization_id = o.id 
      JOIN users u ON om.user_id = u.id 
      WHERE u.id = $1
    `, [USER_ID]);
    console.log('📋 Final memberships:', JSON.stringify(verify.rows, null, 2));

    console.log('🎉 Setup complete! Logout and login again at http://localhost:5175');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.end();
  }
}

setupDefaultOrgAndAdmin();
