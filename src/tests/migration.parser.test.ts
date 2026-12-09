import { describe, it, expect, vi } from 'vitest';
import { parseCreateTableColumns, buildAlterStatements } from '../lib/migrationUtil';

describe('migrationUtil.parseCreateTableColumns', () => {
  it('parses simple CREATE TABLE and returns column defs', () => {
    const sql = `
      CREATE TABLE IF NOT EXISTS users (
        id uuid PRIMARY KEY,
        name text,
        email text UNIQUE
      );
    `;
    const parsed = parseCreateTableColumns(sql);
    expect(parsed.users).toBeDefined();
    expect(parsed.users.some(c => c.includes('email'))).toBeTruthy();
  });

  it('parses columns with DEFAULT and parenthesized types', () => {
    const sql = `
      CREATE TABLE IF NOT EXISTS invoices (
        id uuid PRIMARY KEY,
        amount numeric(10,2) DEFAULT 0.00,
        notes text DEFAULT 'none'
      );
    `;
    const parsed = parseCreateTableColumns(sql);
    expect(parsed.invoices).toBeDefined();
    expect(parsed.invoices.some(c => c.includes('numeric(10,2)'))).toBeTruthy();
    expect(parsed.invoices.some(c => c.includes("DEFAULT 'none'"))).toBeTruthy();
  });

  it('skips GENERATED columns and table constraints', () => {
    const sql = `
      CREATE TABLE IF NOT EXISTS products (
        id uuid PRIMARY KEY,
        name text NOT NULL,
        created_at timestamp DEFAULT now(),
        full_name text GENERATED ALWAYS AS (name || ' suffix') STORED,
        UNIQUE (name),
        CONSTRAINT product_name_chk CHECK (name != '')
      );
    `;
    const parsed = parseCreateTableColumns(sql);
    expect(parsed.products).toBeDefined();
    // Should include name and created_at but NOT full_name (GENERATED)
    expect(parsed.products.some(c => c.includes('name text'))).toBeTruthy();
    expect(parsed.products.some(c => c.includes('created_at'))).toBeTruthy();
    expect(parsed.products.some(c => c.includes('GENERATED'))).toBeFalsy();
    // Should not include table constraints
    expect(parsed.products.some(c => c.includes('UNIQUE'))).toBeFalsy();
    expect(parsed.products.some(c => c.includes('CONSTRAINT'))).toBeFalsy();
  });

  it('handles ARRAY types correctly', () => {
    const sql = `
      CREATE TABLE IF NOT EXISTS collections (
        id uuid PRIMARY KEY,
        tags text[] DEFAULT '{}',
        scores integer[] NOT NULL
      );
    `;
    const parsed = parseCreateTableColumns(sql);
    expect(parsed.collections).toBeDefined();
    expect(parsed.collections.some(c => c.includes('text[]'))).toBeTruthy();
    expect(parsed.collections.some(c => c.includes('integer[]'))).toBeTruthy();
  });
});

describe('migrationUtil.buildAlterStatements', () => {
  it('builds ALTER statements for missing columns (mocked query)', async () => {
    const sql = `
      CREATE TABLE IF NOT EXISTS users (
        id uuid PRIMARY KEY,
        phone text,
        department text
      );
    `;

    const parsed = parseCreateTableColumns(sql);

    // Simula o método de consulta ao banco usando vi.spyOn
    const db = await import('../lib/database');
    const spy = vi.spyOn(db, 'query').mockImplementation(async (_sql: string, params: any[]) => {
      const col = params && params[1];
      if (col === 'phone') return { rows: [] } as any;
      if (col === 'department') return { rows: [{ column_name: 'department' }] } as any;
      return { rows: [{ column_name: col }] } as any;
    });

    const alters = await buildAlterStatements(parsed);
    expect(Array.isArray(alters)).toBeTruthy();
    // Expect phone alter to be present
    expect(alters.some(a => a.includes('phone'))).toBeTruthy();

    spy.mockRestore();
  });
});
