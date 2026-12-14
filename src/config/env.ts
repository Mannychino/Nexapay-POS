import 'dotenv/config';

function positiveInteger(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65_535) {
    throw new Error(`${name} must be an integer between 1 and 65535`);
  }
  return parsed;
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production');
}

function validHttpUrl(value: string | undefined, fallback: string): string {
  const candidate = value || fallback;

  let url: URL;

  try {
    url = new URL(candidate);
  } catch {
    throw new Error('FIBER_RPC_URL must be a valid URL');
  }

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== ''
  ) {
    throw new Error(
      'FIBER_RPC_URL must be a valid HTTP(S) URL without credentials, query, or fragment',
    );
  }

  return url.toString().replace(/\/$/, '');
}

export const env = Object.freeze({

  FIBER_RPC_URL: validHttpUrl(
  process.env.FIBER_RPC_URL,
  'http://127.0.0.1:8227',
),
FIBER_RPC_TIMEOUT_MS: positiveInteger(
  process.env.FIBER_RPC_TIMEOUT_MS,
  5000,
  'FIBER_RPC_TIMEOUT_MS',
),


  NODE_ENV: nodeEnv as 'development' | 'test' | 'production',
  HOST: process.env.HOST || '127.0.0.1',
  PORT: positiveInteger(process.env.PORT, 3000, 'PORT'),
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://nexapay:nexapay@localhost:5432/nexapay',
});
