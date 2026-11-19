// Testa fluxo completo: login -> me -> companies
async function test() {
  try {
    const password = process.env.ADMIN_PASSWORD || process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!password) {
      throw new Error('Defina ADMIN_PASSWORD ou BOOTSTRAP_ADMIN_PASSWORD.');
    }

    // 1. Login
    const loginRes = await fetch('http://localhost:3001/api/v1/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'etcsuporte889@gmail.com', password })
    });
    const loginData = await loginRes.json();
    console.log('Login:', loginRes.status, JSON.stringify(loginData).substring(0, 200));

    if (!loginRes.ok) {
      console.log('Login failed');
      process.exit(1);
    }

    const token = loginData.data?.token || loginData.token;
    console.log('Token:', token ? token.substring(0, 50) + '...' : 'NO TOKEN');

    // 2. /api/auth/me
    const meRes = await fetch('http://localhost:3001/api/v1/v1/auth/me', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const meData = await meRes.json();
    console.log('Me:', meRes.status, JSON.stringify(meData).substring(0, 200));

    // 3. /api/companies
    const compRes = await fetch('http://localhost:3001/api/v1/v1/companies', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const compData = await compRes.json();
    console.log('Companies:', compRes.status, JSON.stringify(compData).substring(0, 200));

    process.exit(0);
  } catch (e: any) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}
test();

