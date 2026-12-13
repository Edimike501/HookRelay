import { Pool, type PoolConfig } from 'pg';
import type { ServiceStatus } from '@hookrelay/contracts';

export interface QueryablePool {
  query(text: string): Promise<unknown>;
}

export function createPgPool(databaseUrl: string, overrides: Partial<PoolConfig> = {}): Pool {
  const pool = new Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 30000,
    max: 20,
    ...overrides,
  });

  // Prevent background idle socket errors from crashing the process unhandled.
  pool.on('error', () => undefined);

  return pool;
}

export async function checkPostgresHealth(pool: QueryablePool): Promise<ServiceStatus> {
  try {
    await pool.query('SELECT 1');
    return 'up';
  } catch {
    return 'down';
  }
}
