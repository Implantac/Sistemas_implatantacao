// Database utilities - server-side only
// This file must never be imported in client-side code

import type { Pool, PoolClient } from 'pg';

let pool: Pool | null = null;
let poolInitialized = false;
const isBrowserEnvironment =
  typeof globalThis !== 'undefined' && 'window' in globalThis;

interface DbConfig {
  connectionString?: string;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl: boolean | { rejectUnauthorized: boolean };
  max: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
}

function getSslConfig(): DbConfig['ssl'] {
  if (process.env.DB_SSL !== 'true') {
    return false;
  }

  const allowInsecureSsl =
    process.env.NODE_ENV !== 'production' &&
    process.env.DB_SSL_REJECT_UNAUTHORIZED === 'false';

  return { rejectUnauthorized: !allowInsecureSsl };
}

function getDbConfig(): DbConfig {
  const password = process.env.DB_PASSWORD;
  if (!password) {
    throw new Error('DB_PASSWORD nao configurado. Defina a variavel de ambiente DB_PASSWORD.');
  }

  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5440', 10),
      database: process.env.DB_NAME || 'implantacao',
      user: process.env.DB_USER || 'implantacao',
      password,
      ssl: getSslConfig(),
      max: parseInt(process.env.DB_POOL_MAX || '20', 10),
      idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT || '30000', 10),
      connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || '5000', 10),
    };
  }

  return {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5440', 10),
    database: process.env.DB_NAME || 'implantacao',
    user: process.env.DB_USER || 'implantacao',
    password,
    ssl: getSslConfig(),
    max: parseInt(process.env.DB_POOL_MAX || '20', 10),
    idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT || '30000', 10),
    connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || '5000', 10),
  };
}

const initializePool = async (): Promise<void> => {
  if (poolInitialized || isBrowserEnvironment) return;

  try {
    const pg = await import('pg');
    const { Pool } = pg;
    pool = new Pool(getDbConfig());

    pool.on('error', (err: Error) => {
      console.error('Unexpected PostgreSQL pool error:', err);
    });

    poolInitialized = true;
  } catch (error) {
    console.error('PostgreSQL pool initialization failed:', error);
    throw new Error('Database connection pool could not be initialized');
  }
};

export const testConnection = async (): Promise<boolean> => {
  try {
    await initializePool();
    if (!pool) return false;

    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    return true;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
};

export const checkDatabaseConnection = testConnection;

export async function query(text: string, params?: unknown[]): Promise<any> {
  await initializePool();
  if (!pool) {
    throw new Error('Database not available');
  }

  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    if (process.env.LOG_SLOW_QUERIES === 'true' && duration > 500) {
      console.warn(`[SLOW QUERY] ${duration}ms: ${text.substring(0, 200)}`);
    }
    return result;
  } catch (error) {
    console.error('Query error:', { query: text.substring(0, 200), params });
    throw error;
  }
}

export async function transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
  await initializePool();
  if (!pool) {
    throw new Error('Database connection pool could not be initialized');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function getPoolStatus(): Promise<{
  totalCount: number;
  idleCount: number;
  waitingCount: number;
}> {
  if (!pool) {
    return { totalCount: 0, idleCount: 0, waitingCount: 0 };
  }
  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
  };
}

export default pool;
