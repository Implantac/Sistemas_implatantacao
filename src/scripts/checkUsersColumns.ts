import { Pool } from 'pg';
import 'dotenv/config';

(async () => {
  if (!process.env.DB_PASSWORD) {
    throw new Error('DB_PASSWORD nao configurado.');
  }

  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5440'),
    database: process.env.DB_NAME || 'implantacao',
    user: process.env.DB_USER || 'implantacao',
    password: process.env.DB_PASSWORD,
  });
  const client = await pool.connect();
  try {
    const res = await client.query("SELECT column_name FROM information_schema.columns WHERE table_name='users'");
    console.log('Users table columns:', res.rows.map(r => r.column_name));
  } catch (err) {
    console.error('Error querying users table columns:', err);
  } finally {
    client.release();
    await pool.end();
  }
})();
