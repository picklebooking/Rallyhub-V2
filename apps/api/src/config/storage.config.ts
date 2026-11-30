export type StorageEnv = Partial<
  Record<
    | 'NODE_ENV'
    | 'R2_ENABLED'
    | 'R2_ACCOUNT_ID'
    | 'R2_ACCESS_KEY_ID'
    | 'R2_SECRET_ACCESS_KEY'
    | 'R2_BUCKET'
    | 'R2_PUBLIC_BUCKET'
    | 'R2_PUBLIC_BASE_URL',
    string
  >
>;
export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /**
   * Optional second bucket for public media (venue photos), served from
   * `publicBaseUrl`. Receipts and QR codes always stay in the private bucket.
   */
  publicMedia: { bucket: string; baseUrl: string } | null;
};

function parsePublicMedia(env: StorageEnv): R2Config['publicMedia'] {
  const bucket = env.R2_PUBLIC_BUCKET?.trim();
  const baseUrl = env.R2_PUBLIC_BASE_URL?.trim();
  if (!bucket && !baseUrl) return null;
  if (!bucket || !baseUrl)
    throw new Error(
      'R2_PUBLIC_BUCKET and R2_PUBLIC_BASE_URL must be set together',
    );
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error('R2_PUBLIC_BASE_URL must be a valid URL');
  }
  if (url.protocol !== 'https:')
    throw new Error('R2_PUBLIC_BASE_URL must start with https://');
  return { bucket, baseUrl: baseUrl.replace(/\/+$/, '') };
}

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
    publicMedia: parsePublicMedia(env),
  };
}
