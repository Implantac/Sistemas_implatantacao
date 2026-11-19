import { query } from '../lib/database';
import bcrypt from 'bcrypt';

(async () => {
  try {
    const password = process.env.ADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!password) {
      throw new Error('Defina ADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD.');
    }
    const loginData = { email: 'etcsuporte889@gmail.com', password };

    const response = await fetch('http://localhost:3001/api/v1/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginData)
    });

    console.log('Status:', response.status);
    const data = await response.json();
    console.log('Response:', JSON.stringify(data, null, 2));

    if (data.success && data.data?.token) {
      const meResponse = await fetch('http://localhost:3001/api/v1/v1/auth/me', {
        headers: { Authorization: `Bearer ${data.data.token}` }
      });
      console.log('Me Status:', meResponse.status);
      const meData = await meResponse.json();
      console.log('Me Response:', JSON.stringify(meData, null, 2));
    }

    process.exit(0);
  } catch (err: any) {
    console.error('Erro:', err.message);
    process.exit(1);
  }
})();

