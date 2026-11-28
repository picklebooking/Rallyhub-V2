import { createHash } from 'node:crypto';
import { classifyDatabaseHost } from '../make-admin/make-admin.logic';

type SeedEnv = Partial<Record<'NODE_ENV' | 'DATABASE_URL' | 'PGHOST', string>>;
export function assertLocalSeedDatabase(env: SeedEnv): string {
  if (env.NODE_ENV === 'production')
    throw new Error('Refusing to seed in production');
  const value = env.DATABASE_URL;
  if (!value)
    throw new Error('DATABASE_URL is required for the development seed');
  const url = new URL(value);
  const effective = classifyDatabaseHost(value, { PGHOST: env.PGHOST });
  const local = new Set(['localhost', '127.0.0.1']);
  if (!local.has(url.hostname) || !effective.ok || !local.has(effective.host))
    throw new Error(
      'Development seed requires a localhost or 127.0.0.1 PostgreSQL database',
    );
  return value;
}
export function seedId(value: string): string {
  const hex = createHash('sha256')
    .update(`rallyhub-demo/${value}`)
    .digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
