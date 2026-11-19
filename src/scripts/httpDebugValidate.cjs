const http = require('http');

function post(payload) {
  const data = JSON.stringify(payload);
  const options = {
    hostname: '127.0.0.1',
    port: 3001,
    path: '/api/debug/validate-user',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data)
    }
  };

  const req = http.request(options, (res) => {
    console.log('STATUS:', res.statusCode);
    console.log('HEADERS:', res.headers);
    let body = '';
    res.setEncoding('utf8');
    res.on('data', (chunk) => { body += chunk; });
    res.on('end', () => {
      console.log('BODY:', body);
    });
  });

  req.on('error', (e) => {
    console.error('REQUEST ERROR:', e.message);
  });

  req.write(data);
  req.end();
}

const ts = Date.now();
const payload = {
  name: `JS-NoConfirm-${ts}`,
  email: `js.no-confirm.${ts}@example.com`,
  password: 'StrongPass1!',
  role: 'trainee',
  companyId: 'saas_company',
  permissions: [],
  isActive: true
};

post(payload);
