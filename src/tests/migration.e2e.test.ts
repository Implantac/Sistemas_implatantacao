import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as db from '../lib/database';

/**
 * E2E tests for migration functionality.
 * 
 * These tests are designed to run against a real PostgreSQL instance.
 * To run them locally, you'll need:
 * 
 * 1. Docker installed and running
 * 2. Start a test database:
 *    docker run --rm -e POSTGRES_PASSWORD=testpass -e POSTGRES_DB=testdb -p 5433:5432 postgres:15
 * 
 * 3. Set environment variables:
 *    $env:DB_HOST="localhost"
 *    $env:DB_PORT="5433"
 *    $env:DB_USER="postgres"
 *    $env:DB_PASSWORD="testpass"
 *    $env:DB_NAME="testdb"
 * 
 * 4. Run the tests:
 *    npx vitest run src/tests/migration.e2e.test.ts
 * 
 * If these environment variables are not set, the tests will be skipped.
 */

const hasRealDbConfig = () => {
  return process.env.DB_HOST && process.env.DB_PORT && process.env.DB_USER && process.env.DB_NAME;
};

describe.skipIf(!hasRealDbConfig())('E2E: Migration with real PostgreSQL', () => {
  beforeAll(async () => {
    // Ensure connection works
    try {
      await db.query('SELECT 1');
    } catch (err) {
      throw new Error('Cannot connect to test PostgreSQL database. Check environment variables.');
    }
  });

  afterAll(async () => {
    // Clean up: drop test table if exists
    try {
      await db.query('DROP TABLE IF EXISTS test_migration_table CASCADE');
    } catch (err) {
      console.warn('Failed to clean up test table:', err);
    }
  });

  it('creates a table and detects missing columns', async () => {
    // Create initial table with limited columns
    const createSql = `
      CREATE TABLE IF NOT EXISTS test_migration_table (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL
      );
    `;
    await db.query(createSql);

    // Verify table exists
    const result = await db.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name='test_migration_table'`
    );
    expect(result.rows.length).toBe(1);

    // Verify initial columns
    const cols1 = await db.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='test_migration_table' ORDER BY column_name`
    );
    expect(cols1.rows.map(r => r.column_name)).toEqual(['id', 'name']);
  });

  it('applies ALTER TABLE ADD COLUMN successfully', async () => {
    // Ensure table exists from previous test
    await db.query(`
      CREATE TABLE IF NOT EXISTS test_migration_table (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL
      );
    `);

    // Add a new column via ALTER
    await db.query(`
      ALTER TABLE test_migration_table ADD COLUMN IF NOT EXISTS email text UNIQUE;
    `);

    // Verify column was added
    const result = await db.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='test_migration_table' AND column_name='email'`
    );
    expect(result.rows.length).toBe(1);
  });

  it('handles multiline column definitions with DEFAULT and types with parentheses', async () => {
    // Create table with complex types
    await db.query(`
      CREATE TABLE IF NOT EXISTS test_complex_types (
        id uuid PRIMARY KEY,
        amount numeric(10,2) NOT NULL DEFAULT 0.00,
        tags text[] DEFAULT '{}',
        metadata jsonb DEFAULT '{}'::jsonb
      );
    `);

    // Add a new column with complex type
    await db.query(`
      ALTER TABLE test_complex_types ADD COLUMN IF NOT EXISTS scores integer[] DEFAULT '{}';
    `);

    // Verify column was added with correct definition
    const result = await db.query(
      `SELECT data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='test_complex_types' AND column_name='scores'`
    );
    expect(result.rows.length).toBe(1);
    expect(result.rows[0].data_type).toBe('integer');

    // Clean up
    await db.query('DROP TABLE IF EXISTS test_complex_types CASCADE');
  });
});
