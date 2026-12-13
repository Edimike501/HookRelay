import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { createPgPool } from '@hookrelay/db';
import type { AppConfig } from '@hookrelay/contracts';
import Redis from 'ioredis';
import type { Pool } from 'pg';
import { WORKER_CONFIG } from '../config/worker-config.module';

export const PG_POOL = Symbol('PG_POOL');
export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

export interface PingableRedis {
  readonly status: string;
  connect(): Promise<void>;
  ping(): Promise<string>;
  quit(): Promise<string>;
  disconnect(): void;
}

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [WORKER_CONFIG],
      useFactory: (config: AppConfig): Pool => createPgPool(config.DATABASE_URL),
    },
    {
      provide: REDIS_CLIENT,
      inject: [WORKER_CONFIG],
      useFactory: (config: AppConfig): Redis => {
        const client = new Redis(config.REDIS_URL, {
          lazyConnect: true,
          connectTimeout: 3000,
          maxRetriesPerRequest: 1,
          retryStrategy: (times: number) => Math.min(times * 500, 3000),
        });
        client.on('error', () => undefined);
        return client;
      },
    },
  ],
  exports: [PG_POOL, REDIS_CLIENT],
})
export class InfraModule implements OnApplicationShutdown {
  constructor(
    @Inject(PG_POOL) private readonly pgPool: Pool,
    @Inject(REDIS_CLIENT) private readonly redis: PingableRedis,
  ) {}

  async onApplicationShutdown(): Promise<void> {
    await Promise.allSettled([
      this.pgPool.end(),
      this.redis.status === 'ready' || this.redis.status === 'connect'
        ? this.redis.quit()
        : Promise.resolve(this.redis.disconnect()),
    ]);
  }
}
