import { query } from '../lib/database';

(async () => {
  try {
    await query(
      "UPDATE users SET name = 'Claudinei da Silva', role = 'admin_saas', permissions = '[\"all\"]', is_active = true WHERE email = 'etcsuporte889@gmail.com'"
    );
    console.log('Admin atualizado: Claudinei da Silva');
    process.exit(0);
  } catch (err: any) {
    console.error('Erro:', err.message);
    process.exit(1);
  }
})();

