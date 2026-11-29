export type StorageEnv = Partial<
  Record<
    | 'NODE_ENV'
    | 'R2_ENABLED'
    | 'R2_ACCOUNT_ID'
    | 'R2_ACCESS_KEY_ID'
    | 'R2_SECRET_ACCESS_KEY'
    | 'R2_BUCKET',
    string
  >
>;
export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
};

export function getR2Config(env: StorageEnv = process.env): R2Config | null {
  if (env.R2_ENABLED !== 'true') return null;
  const required = (key: keyof StorageEnv): string => {
    const value = env[key]?.trim();
    if (!value) throw new Error(`${key} is required when R2_ENABLED=true`);
    return value;
  };
  return {
    accountId: required('R2_ACCOUNT_ID'),
    accessKeyId: required('R2_ACCESS_KEY_ID'),
    secretAccessKey: required('R2_SECRET_ACCESS_KEY'),
    bucket: required('R2_BUCKET'),
  };
}
