import crypto from 'node:crypto';
import {
  ConfigValidationError,
  validateDashboardEnv,
  validateEnv,
  validateSinkEnv,
  type RawEnv,
} from './env';

function createValidRawEnv(overrides: Partial<RawEnv> = {}): RawEnv {
  return {
    NODE_ENV: 'development',
    API_PORT: '3000',
    DASHBOARD_PORT: '3001',
    SINK_PORT: '3002',
    WORKER_METRICS_PORT: '9100',
    API_INTERNAL_URL: 'http://localhost:3000',
    DATABASE_URL: 'postgresql://hookrelay:hookrelay@localhost:5432/hookrelay',
    REDIS_URL: 'redis://localhost:6379',
    ENCRYPTION_KEY: crypto.randomBytes(32).toString('base64'),
    API_KEY_PEPPER: crypto.randomBytes(32).toString('base64'),
    SESSION_SECRET: crypto.randomBytes(32).toString('base64'),
    DELIVERY_TIMEOUT_MS: '10000',
    MAX_ATTEMPTS: '6',
    LEASE_SECONDS: '60',
    RELAY_INTERVAL_MS: '1000',
    RELAY_BATCH_SIZE: '50',
    WORKER_CONCURRENCY: '10',
    ENDPOINT_CONCURRENCY: '3',
    MAX_RESPONSE_BYTES: '65536',
    MAX_PAYLOAD_BYTES: '262144',
    INGEST_RATE_PER_MINUTE: '600',
    ALLOW_PRIVATE_TARGETS: 'false',
    ...overrides,
  };
}

describe('validateEnv', () => {
  it('parses a complete valid environment and converts numbers and booleans strictly', () => {
    const config = validateEnv(createValidRawEnv());

    expect(config.NODE_ENV).toBe('development');
    expect(config.API_PORT).toBe(3000);
    expect(config.DASHBOARD_PORT).toBe(3001);
    expect(config.SINK_PORT).toBe(3002);
    expect(config.WORKER_METRICS_PORT).toBe(9100);
    expect(config.MAX_ATTEMPTS).toBe(6);
    expect(config.ALLOW_PRIVATE_TARGETS).toBe(false);
  });

  it('rejects missing required secrets and never leaks secret values in error messages', () => {
    const leakedCandidate = 'short-secret';
    const raw = createValidRawEnv({
      ENCRYPTION_KEY: '',
      API_KEY_PEPPER: leakedCandidate,
      SESSION_SECRET: undefined,
    });

    expect(() => validateEnv(raw)).toThrow(ConfigValidationError);
    try {
      validateEnv(raw);
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigValidationError);
      const configError = error as ConfigValidationError;
      const fields = configError.issues.map((issue) => issue.field);
      expect(fields).toEqual(
        expect.arrayContaining(['ENCRYPTION_KEY', 'API_KEY_PEPPER', 'SESSION_SECRET']),
      );
      expect(configError.message).not.toContain(leakedCandidate);
    }
  });

  it('rejects ENCRYPTION_KEY when decoded byte length is not 32 bytes', () => {
    const sixteenByteKey = crypto.randomBytes(16).toString('base64');
    expect(() => validateEnv(createValidRawEnv({ ENCRYPTION_KEY: sixteenByteKey }))).toThrow(
      /ENCRYPTION_KEY must be a base64-encoded 32-byte key/,
    );
  });

  it('allows ALLOW_PRIVATE_TARGETS=true in development and test', () => {
    const devConfig = validateEnv(
      createValidRawEnv({ NODE_ENV: 'development', ALLOW_PRIVATE_TARGETS: 'true' }),
    );
    const testConfig = validateEnv(
      createValidRawEnv({ NODE_ENV: 'test', ALLOW_PRIVATE_TARGETS: 'true' }),
    );

    expect(devConfig.ALLOW_PRIVATE_TARGETS).toBe(true);
    expect(testConfig.ALLOW_PRIVATE_TARGETS).toBe(true);
  });

  it('refuses to start in production when ALLOW_PRIVATE_TARGETS is true across all apps', () => {
    expect(() =>
      validateEnv(createValidRawEnv({ NODE_ENV: 'production', ALLOW_PRIVATE_TARGETS: 'true' })),
    ).toThrow(/ALLOW_PRIVATE_TARGETS must be false when NODE_ENV is production/);

    expect(() =>
      validateDashboardEnv({
        NODE_ENV: 'production',
        DASHBOARD_PORT: '3001',
        API_INTERNAL_URL: 'http://localhost:3000',
        ALLOW_PRIVATE_TARGETS: 'true',
      }),
    ).toThrow(/ALLOW_PRIVATE_TARGETS must be false when NODE_ENV is production/);

    expect(() =>
      validateSinkEnv({
        NODE_ENV: 'production',
        SINK_PORT: '3002',
        ALLOW_PRIVATE_TARGETS: 'true',
      }),
    ).toThrow(/ALLOW_PRIVATE_TARGETS must be false when NODE_ENV is production/);
  });

  it('rejects malformed URLs, out-of-range ports, and non-boolean strings', () => {
    expect(() =>
      validateEnv(
        createValidRawEnv({
          API_PORT: '70000',
          DATABASE_URL: 'http://localhost:5432/not-postgres',
          REDIS_URL: 'not-a-url',
          ALLOW_PRIVATE_TARGETS: 'yes',
        }),
      ),
    ).toThrow(ConfigValidationError);
  });
});
