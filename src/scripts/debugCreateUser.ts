import { query } from '../lib/database';
import bcrypt from 'bcrypt';

(async () => {
  try {
    const user = {
      name: 'Debug User',
      email: `debug.user.${Date.now()}@example.com`,
      password: 'StrongPass1!',
      role: 'user',
      companyId: 'saas_company',
      permissions: [],
      isActive: true
    };

    console.log('Attempting to create user:', user.email);

    const hashedPassword = await bcrypt.hash(user.password, 10);

    const result = await query(
      `INSERT INTO users (name, email, role, avatar, company_id, permissions, is_active, last_login, password, phone, department, birth_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING id, name, email, role`,
      [
        user.name,
        user.email,
        user.role,
        null,
        user.companyId === 'saas_company' ? null : user.companyId,
        JSON.stringify(user.permissions),
        user.isActive,
        null,
        hashedPassword,
        null,
        null,
        null,
      ],
    );

    console.log('Created user:', result.rows[0]);
    process.exit(0);
  } catch (err: any) {
    console.error('Error creating user (debug script):', err.message || err);
    process.exit(2);
  }
})();

