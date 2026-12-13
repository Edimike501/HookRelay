import 'reflect-metadata';
import { HealthService } from './health.service';
import type { PingableRedis } from '../infra/infra.module';

describe('HealthService (worker)', () => {
  it('reports status "ok" when both PostgreSQL and Redis are healthy', async () => {
    const pgPool = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    const redis: PingableRedis = {
      status: 'ready',
      connect: jest.fn().mockResolvedValue(undefined),
      ping: jest.fn().mockResolvedValue('PONG'),
      quit: jest.fn().mockResolvedValue('OK'),
      disconnect: jest.fn(),
    };

    const service = new HealthService(pgPool, redis);
    const result = await service.check();

    expect(result.status).toBe('ok');
    expect(result.services).toEqual({ postgres: 'up', redis: 'up' });
  });
});
