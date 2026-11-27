import { query, transaction } from '../lib/database';
import type { PoolClient } from 'pg';
import { logPerformance, logError } from '../config/logger';

export interface QueryOptions {
  page?: number;
  limit?: number;
  orderBy?: string;
  orderDirection?: 'ASC' | 'DESC';
}

export class RepositoryError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'RepositoryError';
  }
}

export abstract class BaseRepository {
  protected tableName: string;

  constructor(tableName?: string) {
    if (tableName) this.tableName = tableName;
  }

  protected async exec<T = any>(
    sql: string,
    params: unknown[],
    organizationId: string,
    operationName?: string,
    client?: PoolClient
  ): Promise<{ rows: T[]; rowCount: number }> {
    const start = Date.now();

    if (!organizationId || organizationId.trim() === '') {
      throw new RepositoryError('organizationId e obrigatorio para todas as operacoes', 'MISSING_TENANT');
    }

    try {
      const result = client ? await client.query(sql, params) : await query(sql, params);
      if (operationName) {
        logPerformance(operationName, Date.now() - start, { table: this.tableName });
      }
      return { rows: result.rows as T[], rowCount: result.rowCount || 0 };
    } catch (err) {
      // Query parameters can include password hashes, personal data and tokens.
      // Do not duplicate them in structured logs when the query fails.
      logError(err as Error, { table: this.tableName, operation: operationName });
      throw err;
    }
  }

  protected async execTx<T = any>(
    callback: (client: any) => Promise<T>,
    operationName?: string
  ): Promise<T> {
    const start = Date.now();
    try {
      const result = await transaction(callback);
      if (operationName) {
        logPerformance(operationName, Date.now() - start, { table: this.tableName });
      }
      return result;
    } catch (err) {
      logError(err as Error, { table: this.tableName, operation: operationName });
      throw err;
    }
  }

  protected buildPagination(opts: QueryOptions): { limit: number; offset: number; clause: string } {
    const limit = Math.min(opts.limit || 50, 200);
    const page = Math.max(opts.page || 1, 1);
    const offset = (page - 1) * limit;
    return { limit, offset, clause: `LIMIT ${limit} OFFSET ${offset}` };
  }

  protected buildOrderBy(opts: QueryOptions): string {
    if (!opts.orderBy) return '';
    const direction = opts.orderDirection === 'DESC' ? 'DESC' : 'ASC';
    return `ORDER BY ${opts.orderBy} ${direction}`;
  }

  protected normalizeOrganizationId(organizationId: string | undefined | null, fallback?: string): string {
    const resolved = organizationId || fallback;
    if (!resolved || resolved.trim() === '') {
      throw new RepositoryError('organizationId nao pode ser vazio', 'MISSING_TENANT');
    }
    return resolved;
  }
}

