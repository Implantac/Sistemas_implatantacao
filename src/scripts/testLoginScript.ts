import { query } from '../lib/database';
import bcrypt from 'bcrypt';

(async () => {
  try {
    const password = process.env.ADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!password) {
      throw new Error('Defina ADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD.');
    }

    // 1. Verificar se usuario existe
    const userRes = await query(
      'SELECT id, name, email, password, role, is_active FROM users WHERE email = $1',
      ['etcsuporte889@gmail.com']
    );

    if (userRes.rows.length === 0) {
      console.log('❌ Usuario nao encontrado');
      process.exit(1);
    }

    const user = userRes.rows[0];
    console.log('Usuario encontrado:', user.email);
    console.log('Nome:', user.name);
    console.log('Role:', user.role);
    console.log('Ativo:', user.is_active);
    console.log('Hash length:', user.password?.length);

    // 2. Testar senha
    const valid = await bcrypt.compare(password, user.password);
    console.log('Senha valida:', valid ? '✅ SIM' : '❌ NAO');

    if (!valid) {
      console.log('\n⚠️ Recriando com senha correta...');
      const newHash = await bcrypt.hash(password, 10);
      await query(
        'UPDATE users SET password = $1, is_active = true WHERE email = $2',
        [newHash, 'etcsuporte889@gmail.com']
      );
      console.log('✅ Senha atualizada');
    }

    process.exit(0);
  } catch (err: any) {
    console.error('Erro:', err.message);
    process.exit(1);
  }
})();

