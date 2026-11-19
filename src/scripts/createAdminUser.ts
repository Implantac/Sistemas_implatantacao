import { query } from '../lib/database';
import bcrypt from 'bcrypt';

(async () => {
  try {
    const password = process.env.ADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!password) {
      throw new Error('Defina ADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD antes de criar o admin.');
    }

    const adminUser = {
      name: process.env.ADMIN_NAME || 'Admin Support',
      email: process.env.ADMIN_EMAIL || 'etcsuporte889@gmail.com',
      password,
      role: process.env.ADMIN_ROLE || 'admin_saas',
      companyId: null,
      permissions: ['all'],
      isActive: true
    };

    console.log('Attempting to create admin user:', adminUser.email);

    const hashedPassword = await bcrypt.hash(adminUser.password, 10);

    const result = await query(
      `INSERT INTO users (name, email, role, avatar, company_id, permissions, is_active, last_login, password, phone, department, birth_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING id, name, email, role, permissions, is_active`,
      [
        adminUser.name,
        adminUser.email,
        adminUser.role,
        null,
        adminUser.companyId,
        JSON.stringify(adminUser.permissions),
        adminUser.isActive,
        null,
        hashedPassword,
        null,
        null,
        null,
      ],
    );

    const created = result.rows[0];
    console.log('Created admin user successfully!');
    console.log('User ID:', created.id);
    console.log('Email:', created.email);
    console.log('Role:', created.role);
    console.log('Permissions:', created.permissions);
    process.exit(0);
  } catch (err: any) {
    if (err.code === '23505') {
      console.error('Error: User with this email already exists');
    } else {
      console.error('Error creating admin user:', err.message);
    }
    process.exit(1);
  }
})();

