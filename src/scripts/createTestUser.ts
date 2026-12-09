import { query } from '../lib/database';
import bcrypt from 'bcrypt';

async function createTestUser() {
  try {
    const password = process.env.TEST_USER_PASSWORD || process.env.ADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!password) {
      throw new Error('Defina TEST_USER_PASSWORD, ADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD.');
    }

    console.log('🔧 Creating test user...');

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 10);
    console.log('Password hash created');

    // Create a company first
    const { rows: companyRows } = await query(
      `INSERT INTO companies (name, fantasy_name, cnpj, email, phone, address) 
       VALUES ('Use Sistemas', 'Use Sistemas', '12345678901234', 'contato@usesistemas.com.br', '11999999999', '{}') 
       RETURNING id`
    );
    
    const companyId = companyRows[0].id;
    console.log('Company created:', companyId);

    // Create the user
    await query(
      `INSERT INTO users (name, email, password, role, company_id, is_active) 
       VALUES ('Admin', 'etcsuporte889@gmail.com', $1, 'admin', $2, true)`,
      [passwordHash, companyId]
    );

    console.log('✅ Test user created successfully!');
    console.log('Email: etcsuporte889@gmail.com');
    console.log('Password: valor configurado em TEST_USER_PASSWORD/ADMIN_PASSWORD/BOOTSTRAP_ADMIN_PASSWORD');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating test user:', error);
    process.exit(1);
  }
}

createTestUser();
