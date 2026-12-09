// Testa GETs no backend para diagnosticar erro 400
async function test() {
  const tests = [
    { url: 'http://localhost:3001/api/v1/v1/health', desc: 'Health (public)' },
    { url: 'http://localhost:3001/api/v1/v1/companies', desc: 'Companies (no auth)' },
    { url: 'http://localhost:3001/api/v1/v1/companies', desc: 'Companies (with auth)', token: 'fake' },
  ];

  for (const t of tests) {
    const headers: Record<string, string> = {};
    if (t.token) headers['Authorization'] = `Bearer ${t.token}`;
    try {
      const res = await fetch(t.url, { headers });
      const text = await res.text();
      console.log(`${t.desc}: ${res.status} - ${text.substring(0, 200)}`);
    } catch (e: any) {
      console.log(`${t.desc}: ERROR - ${e.message}`);
    }
  }
  process.exit(0);
}
test();

