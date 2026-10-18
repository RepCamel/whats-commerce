import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {requiredEnv} from '@ex-operato/api-kit';
import {appVersion} from '../../../scripts/app-version';

const trimSlash = (s: string) => s.replace(/\/$/, '');

function readEnv() {
  const isProduction = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT ?? 3100);
  const user = requiredEnv('POSTGRES_USER');
  const pass = requiredEnv('POSTGRES_PASS');
  const name = requiredEnv('POSTGRES_NAME');
  const jwtSecret = requiredEnv('JWT_SECRET');
  if (isProduction && (jwtSecret.startsWith('change-me') || jwtSecret.length < 32)) {
    throw new Error('JWT_SECRET must be a random string of at least 32 characters in production');
  }
  const webDist = process.env.WEB_DIST ?? fileURLToPath(new URL('../../web/dist', import.meta.url));
  return {
    isProduction,
    port,
    host: process.env.HOST ?? (isProduction ? '0.0.0.0' : '127.0.0.1'),
    webUrl: trimSlash(process.env.WEB_URL ?? 'http://localhost:5180'),
    publicUrl: process.env.PUBLIC_URL ? trimSlash(process.env.PUBLIC_URL) : undefined,
    trustProxy: Number(process.env.TRUST_PROXY ?? 0),
    webDist: existsSync(`${webDist}/index.html`) ? webDist : undefined,
    databaseUrl: `postgres://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${process.env.POSTGRES_HOST ?? 'localhost'}:${process.env.POSTGRES_PORT ?? '5436'}/${encodeURIComponent(name)}`,
    jwtSecret,
  };
}

export const env = readEnv();
export const APP_VERSION = appVersion(new URL('../../..', import.meta.url).pathname, process.env.APP_VERSION);
