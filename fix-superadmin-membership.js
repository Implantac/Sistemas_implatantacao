import 'dotenv/config';
import { Client } from 'pg';
import crypto from 'crypto';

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

async function fixSuperAdminMembership() {
  try {
    await client.connect();
    console.log('✅ Connected to PostgreSQL');

    const USER_EMAIL = 'etcsuporte889@gmail.com';
    const USER_ROLE = 'admin';
    const USER_ID = '88c88db1-ffe9-4869-8ec7-77e4c9227ad4';

    // Get all organizations
    const orgsResult = await client.query('SELECT id FROM organizations');
    console.log(`Found ${orgsResult.rows.length} organizations`);

    const inserted = [];
    for (const org of orgsResult.rows) {
      // Check if membership exists
      const existing = await client.query(
        'SELECT id FROM organization_memberships WHERE organization_id = $1 AND user_id = $2',
        [org.id, USER_ID]
      );

      if (existing.rows.length === 0) {
        const membershipId = crypto.randomUUID();
        await client.query(
          `INSERT INTO organization_memberships (id, organization_id, user_id, role, is_primary)
           VALUES ($1, $2, $3, $4, true)`,
          [membershipId, org.id, USER_ID, USER_ROLE]
        );
        console.log(`✅ Added admin membership to org ${org.id}`);
        inserted.push(org.id);
      } else {
        console.log(`ℹ️ Membership already exists for org ${org.id}`);
      }
    }

    console.log(`Summary: Added ${inserted.length} new admin memberships`);
    console.log('🔄 Logout/login required to refresh session');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.end();
  }
}

fixSuperAdminMembership();
