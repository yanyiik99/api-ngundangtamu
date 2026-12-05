import { registerAs } from '@nestjs/config';

export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  name: string;
  poolMax: number;
}

export interface SecurityConfig {
  jwtSecret: string;
  apiKey: string;
  requestTimeoutMs: number;
  rateLimitTtlMs: number;
  rateLimitMax: number;
}

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  endpoint: string;
  publicUrl: string;
}

export const databaseConfig = registerAs('database', (): DatabaseConfig => ({
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? '',
  name: process.env.DB_NAME ?? '',
  poolMax: Number(process.env.DB_POOL_MAX ?? 10),
}));

export const securityConfig = registerAs('security', (): SecurityConfig => ({
  jwtSecret: process.env.JWT_SECRET ?? '',
  apiKey: process.env.API_KEY ?? '',
  requestTimeoutMs: Number(process.env.REQUEST_TIMEOUT_MS ?? 30000),
  rateLimitTtlMs: Number(process.env.RATE_LIMIT_TTL_MS ?? 60000),
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX ?? 100),
}));

export const r2Config = registerAs('r2', (): R2Config => {
  const accountId = process.env.R2_ACCOUNT_ID ?? '';
  const endpoint =
    process.env.R2_ENDPOINT ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');
  const publicUrl = (process.env.R2_PUBLIC_URL ?? '').replace(/\/+$/, '');

  return {
    accountId,
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
    bucketName: process.env.R2_BUCKET_NAME ?? '',
    endpoint,
    publicUrl,
  };
});
