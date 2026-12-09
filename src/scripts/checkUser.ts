import { query } from '../lib/database';
import bcrypt from 'bcrypt';

(async () => {
  try {
    const password = process.env.ADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD;
    const result = await query(
      'SELECT id, name, email, role, is_active, password, company_id, organization_id FROM users WHERE email = $1',
      ['etcsuporte889@gmail.com']
    );
    if (result.rows.length === 0) {
      console.log('Usuario nao encontrado');
      process.exit(1);
    }

    const user = result.rows[0];
    console.log('Usuario encontrado:');
    console.log('  ID:', user.id);
    console.log('  Nome:', user.name);
    console.log('  Email:', user.email);
    console.log('  Role:', user.role);
    console.log('  is_active:', user.is_active);
    console.log('  company_id:', user.company_id);
    console.log('  organization_id:', user.organization_id);
    console.log('  Password hash:', user.password ? user.password.substring(0, 20) + '...' : 'NULL');

    if (password) {
      const valid = await bcrypt.compare(password, user.password);
      console.log('  Senha valida:', valid);
    } else {
      console.log('  Senha valida: defina ADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD para validar');
    }

    process.exit(0);
  } catch (err: any) {
    console.error('Erro:', err.message);
    process.exit(1);
  }
})();

