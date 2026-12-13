import 'reflect-metadata';
import { HealthService } from './health.service';
import type { PingableRedis } from '../infra/infra.module';

function createRedisDouble(overrides: Partial<PingableRedis> = {}): PingableRedis {
  return {
    status: 'ready',
    connect: jest.fn().mockResolvedValue(undefined),
    ping: jest.fn().mockResolvedValue('PONG'),
    quit: jest.fn().mockResolvedValue('OK'),
    disconnect: jest.fn(),
    ...overrides,
  };
}

describe('HealthService (api)', () => {
  it('reports status "ok" when both PostgreSQL and Redis respond', async () => {
    const pgPool = { query: jest.fn().mockResolvedValue({ rows: [{ '?column?': 1 }] }) };
    const redis = createRedisDouble({ status: 'wait' });
    const service = new HealthService(pgPool, redis);

    const result = await service.check();

    expect(redis.connect).toHaveBeenCalledTimes(1);
    expect(result.status).toBe('ok');
    expect(result.services).toEqual({ postgres: 'up', redis: 'up' });
  });

  it('reports status "degraded" when PostgreSQL is unreachable', async () => {
    const pgPool = { query: jest.fn().mockRejectedValue(new Error('connection refused')) };
    const redis = createRedisDouble();
    const service = new HealthService(pgPool, redis);

    const result = await service.check();

    expect(result.status).toBe('degraded');
    expect(result.services).toEqual({ postgres: 'down', redis: 'up' });
  });

  it('reports status "degraded" when Redis ping fails', async () => {
    const pgPool = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    const redis = createRedisDouble({
      ping: jest.fn().mockRejectedValue(new Error('redis down')),
    });
    const service = new HealthService(pgPool, redis);

    const result = await service.check();

    expect(result.status).toBe('degraded');
    expect(result.services).toEqual({ postgres: 'up', redis: 'down' });
  });
});
