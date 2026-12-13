import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

export type RawEnv = Record<string, string | undefined>;

export class ConfigValidationError extends Error {
  public readonly issues: ReadonlyArray<{ field: string; message: string }>;

  constructor(issues: ReadonlyArray<{ field: string; message: string }>) {
    const details = issues.map((issue) => `  - ${issue.field}: ${issue.message}`).join('\n');
    super(`Invalid environment configuration:\n${details}`);
    this.name = 'ConfigValidationError';
    this.issues = issues;
  }
}

/**
 * Walks upward from `startDir` looking for the monorepo `.env` file and loads it
 * via Node's built-in `process.loadEnvFile` without overwriting existing env vars.
 */
export function loadDotEnvFile(startDir: string = process.cwd()): string | null {
  let current = path.resolve(startDir);
  for (let depth = 0; depth < 6; depth += 1) {
    const candidate = path.join(current, '.env');
    if (fs.existsSync(candidate)) {
      if (typeof process.loadEnvFile === 'function') {
        process.loadEnvFile(candidate);
      }
      return candidate;
    }
    const workspaceMarker = path.join(current, 'pnpm-workspace.yaml');
    if (fs.existsSync(workspaceMarker)) {
      break;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return null;
}

function intEnvField(options: { min: number; max?: number; label: string }) {
  return z
    .string({ error: `${options.label} is required` })
    .trim()
    .refine((value) => /^-?\d+$/.test(value), {
      message: `${options.label} must be an integer`,
    })
    .transform((value) => Number.parseInt(value, 10))
    .refine((num) => num >= options.min, {
      message: `${options.label} must be >= ${options.min}`,
    })
    .refine((num) => (options.max !== undefined ? num <= options.max : true), {
      message: `${options.label} must be <= ${options.max ?? ''}`,
    });
}

function portField(label: string) {
  return intEnvField({ min: 1, max: 65535, label });
}

function positiveIntField(label: string) {
  return intEnvField({ min: 1, label });
}

const strictBooleanField = (label: string) =>
  z
    .string({ error: `${label} is required (expected "true" or "false")` })
    .trim()
    .refine((value) => value === 'true' || value === 'false', {
      message: `${label} must be explicitly "true" or "false"`,
    })
    .transform((value) => value === 'true');

function urlField(label: string, allowedProtocols: ReadonlyArray<string>) {
  return z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} must not be empty`)
    .refine(
      (value) => {
        try {
          const parsed = new URL(value);
          return allowedProtocols.includes(parsed.protocol) && parsed.hostname.length > 0;
        } catch {
          return false;
        }
      },
      {
        message: `${label} must be a valid URL with protocol ${allowedProtocols.join(' or ')}`,
      },
    );
}

const encryptionKeyField = z
  .string({ error: 'ENCRYPTION_KEY is required' })
  .trim()
  .refine(
    (value) => {
      if (value.length === 0 || value.length % 4 !== 0) {
        return false;
      }
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
        return false;
      }
      return Buffer.from(value, 'base64').byteLength === 32;
    },
    {
      message:
        'ENCRYPTION_KEY must be a base64-encoded 32-byte key (generate with: openssl rand -base64 32)',
    },
  );

function secretField(label: string) {
  return z
    .string({ error: `${label} is required` })
    .trim()
    .min(16, `${label} must be at least 16 characters long (generate with: openssl rand -base64 32)`);
}

const nodeEnvField = z.enum(['development', 'test', 'production'], {
  error: 'NODE_ENV must be one of "development", "test", or "production"',
});

function enforceProductionSafety<
  T extends { NODE_ENV: 'development' | 'test' | 'production'; ALLOW_PRIVATE_TARGETS: boolean },
>(data: T, ctx: z.RefinementCtx): void {
  if (data.NODE_ENV === 'production' && data.ALLOW_PRIVATE_TARGETS) {
    ctx.addIssue({
      code: 'custom',
      path: ['ALLOW_PRIVATE_TARGETS'],
      message: 'ALLOW_PRIVATE_TARGETS must be false when NODE_ENV is production',
    });
  }
}

export const envSchema = z
  .object({
    NODE_ENV: nodeEnvField,
    API_PORT: portField('API_PORT'),
    DASHBOARD_PORT: portField('DASHBOARD_PORT'),
    SINK_PORT: portField('SINK_PORT'),
    WORKER_METRICS_PORT: portField('WORKER_METRICS_PORT'),
    API_INTERNAL_URL: urlField('API_INTERNAL_URL', ['http:', 'https:']),

    DATABASE_URL: urlField('DATABASE_URL', ['postgres:', 'postgresql:']),
    REDIS_URL: urlField('REDIS_URL', ['redis:', 'rediss:']),

    ENCRYPTION_KEY: encryptionKeyField,
    API_KEY_PEPPER: secretField('API_KEY_PEPPER'),
    SESSION_SECRET: secretField('SESSION_SECRET'),

    DELIVERY_TIMEOUT_MS: positiveIntField('DELIVERY_TIMEOUT_MS'),
    MAX_ATTEMPTS: positiveIntField('MAX_ATTEMPTS'),
    LEASE_SECONDS: positiveIntField('LEASE_SECONDS'),
    RELAY_INTERVAL_MS: positiveIntField('RELAY_INTERVAL_MS'),
    RELAY_BATCH_SIZE: positiveIntField('RELAY_BATCH_SIZE'),
    WORKER_CONCURRENCY: positiveIntField('WORKER_CONCURRENCY'),
    ENDPOINT_CONCURRENCY: positiveIntField('ENDPOINT_CONCURRENCY'),
    MAX_RESPONSE_BYTES: positiveIntField('MAX_RESPONSE_BYTES'),

    MAX_PAYLOAD_BYTES: positiveIntField('MAX_PAYLOAD_BYTES'),
    INGEST_RATE_PER_MINUTE: positiveIntField('INGEST_RATE_PER_MINUTE'),

    ALLOW_PRIVATE_TARGETS: strictBooleanField('ALLOW_PRIVATE_TARGETS'),
  })
  .superRefine(enforceProductionSafety);

export type AppConfig = z.infer<typeof envSchema>;

export const dashboardEnvSchema = z
  .object({
    NODE_ENV: nodeEnvField,
    DASHBOARD_PORT: portField('DASHBOARD_PORT'),
    API_INTERNAL_URL: urlField('API_INTERNAL_URL', ['http:', 'https:']),
    ALLOW_PRIVATE_TARGETS: strictBooleanField('ALLOW_PRIVATE_TARGETS'),
  })
  .superRefine(enforceProductionSafety);

export type DashboardConfig = z.infer<typeof dashboardEnvSchema>;

export const sinkEnvSchema = z
  .object({
    NODE_ENV: nodeEnvField,
    SINK_PORT: portField('SINK_PORT'),
    ALLOW_PRIVATE_TARGETS: strictBooleanField('ALLOW_PRIVATE_TARGETS'),
  })
  .superRefine(enforceProductionSafety);

export type SinkConfig = z.infer<typeof sinkEnvSchema>;

function parseWithSchema<T>(schema: z.ZodType<T>, rawEnv: RawEnv): T {
  const result = schema.safeParse(rawEnv);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : 'env',
      message: issue.message,
    }));
    throw new ConfigValidationError(issues);
  }
  return result.data;
}

export function validateEnv(rawEnv: RawEnv): AppConfig {
  return parseWithSchema(envSchema, rawEnv);
}

export function validateDashboardEnv(rawEnv: RawEnv): DashboardConfig {
  return parseWithSchema(dashboardEnvSchema, rawEnv);
}

export function validateSinkEnv(rawEnv: RawEnv): SinkConfig {
  return parseWithSchema(sinkEnvSchema, rawEnv);
}

export function loadConfigOrExit(rawEnv?: RawEnv): AppConfig {
  if (!rawEnv) {
    loadDotEnvFile();
  }
  try {
    return validateEnv(rawEnv ?? process.env);
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      process.stderr.write(`[config] ${error.message}\n`);
      process.exit(1);
    }
    throw error;
  }
}

export function loadDashboardConfigOrExit(rawEnv?: RawEnv): DashboardConfig {
  if (!rawEnv) {
    loadDotEnvFile();
  }
  try {
    return validateDashboardEnv(rawEnv ?? process.env);
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      process.stderr.write(`[config] ${error.message}\n`);
      process.exit(1);
    }
    throw error;
  }
}

export function loadSinkConfigOrExit(rawEnv?: RawEnv): SinkConfig {
  if (!rawEnv) {
    loadDotEnvFile();
  }
  try {
    return validateSinkEnv(rawEnv ?? process.env);
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      process.stderr.write(`[config] ${error.message}\n`);
      process.exit(1);
    }
    throw error;
  }
}
