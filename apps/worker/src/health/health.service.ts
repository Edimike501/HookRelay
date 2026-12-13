import { Inject, Injectable } from '@nestjs/common';
import type { HealthResponse, ServiceStatus } from '@hookrelay/contracts';
import { checkPostgresHealth, type QueryablePool } from '@hookrelay/db';
import { PG_POOL, REDIS_CLIENT, type PingableRedis } from '../infra/infra.module';

@Injectable()
export class HealthService {
  constructor(
    @Inject(PG_POOL) private readonly pgPool: QueryablePool,
    @Inject(REDIS_CLIENT) private readonly redis: PingableRedis,
  ) {}

  async check(): Promise<HealthResponse> {
    const [postgres, redis] = await Promise.all([
      checkPostgresHealth(this.pgPool),
      this.checkRedis(),
    ]);

    const status = postgres === 'up' && redis === 'up' ? 'ok' : 'degraded';

    return {
      status,
      services: {
        postgres,
        redis,
      },
      timestamp: new Date().toISOString(),
    };
  }

  private async checkRedis(): Promise<ServiceStatus> {
    try {
      if (this.redis.status === 'wait') {
        await this.redis.connect();
      }
      const response = await this.redis.ping();
      return response === 'PONG' ? 'up' : 'down';
    } catch {
      return 'down';
    }
  }
}
