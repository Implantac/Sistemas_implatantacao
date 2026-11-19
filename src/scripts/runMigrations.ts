import { Pool } from 'pg';
import 'dotenv/config';

async function runMigrations() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run migrations in production');
    process.exit(1);
  }

  if (!process.env.DB_PASSWORD) {
    console.error('DB_PASSWORD nao configurado.');
    process.exit(1);
  }

  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    const sqlPath = path.resolve(process.cwd(), 'database_setup.sql');
    const sql = await fs.readFile(sqlPath, 'utf8');

    const statements = sql
      .split(/;\s*\n/)
      .map(s => s.trim())
      .filter(Boolean);

    const pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5440'),
      database: process.env.DB_NAME || 'implantacao',
      user: process.env.DB_USER || 'implantacao',
      password: process.env.DB_PASSWORD,
    });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const stmt of statements) {
        await client.query(stmt);
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
      await pool.end();
    }

    console.log(`Executed ${statements.length} statements`);
    process.exit(0);
  } catch (error: any) {
    console.error('Error running migrations:', error);
    process.exit(1);
  }
}

runMigrations();
