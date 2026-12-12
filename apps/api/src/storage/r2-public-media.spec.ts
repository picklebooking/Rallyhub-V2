import { getR2Config } from '../config/storage.config';
import { R2StorageService } from './r2-storage.service';
import { qrKey, venueImageKey } from './storage.rules';

const base = {
  accountId: 'test-account',
  accessKeyId: 'test-access',
  secretAccessKey: 'test-secret',
  bucket: 'private-test',
};
const publicMedia = {
  bucket: 'public-test',
  baseUrl: 'https://media.example.test',
};

describe('R2 public venue media', () => {
  const cover = venueImageKey('venue-1', 'cover', 'jpg');

  it('exposes only permanent public media URLs for sharing', () => {
    const storage = new R2StorageService({ ...base, publicMedia });
    expect(storage.permanentUrl(cover)).toBe(`${publicMedia.baseUrl}/${cover}`);
    expect(storage.permanentUrl(qrKey('venue-1', 'png'))).toBeNull();
    expect(
      new R2StorageService({ ...base, publicMedia: null }).permanentUrl(cover),
    ).toBeNull();
    expect(() => storage.permanentUrl('venues/../secret')).toThrow();
  });

  it('returns a permanent public URL for venue photos', async () => {
    const storage = new R2StorageService({ ...base, publicMedia });
    await expect(storage.publicUrl(cover)).resolves.toBe(
      `https://media.example.test/${cover}`,
    );
  });

  it('keeps non-venue objects on short-lived signed URLs', async () => {
    const storage = new R2StorageService({ ...base, publicMedia });
    const url = new URL(await storage.publicUrl(qrKey('venue-1', 'png')));
    expect(url.hostname).toContain('r2.cloudflarestorage.com');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
  });

  it('falls back to a signed URL when no public media is configured', async () => {
    const storage = new R2StorageService({ ...base, publicMedia: null });
    const url = new URL(await storage.publicUrl(cover));
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
  });

  it('uploads venue photos to the public bucket and QR codes to the private one', async () => {
    const storage = new R2StorageService({ ...base, publicMedia });
    const photo = await storage.createUploadUrl(cover, 'image/jpeg', 10);
    const qr = await storage.createUploadUrl(
      qrKey('venue-1', 'png'),
      'image/png',
      10,
    );
    expect(new URL(photo.uploadUrl).hostname).toMatch(/^public-test\./);
    expect(new URL(qr.uploadUrl).hostname).toMatch(/^private-test\./);
  });

  it('rejects a malformed key instead of building a URL', async () => {
    const storage = new R2StorageService({ ...base, publicMedia });
    await expect(storage.publicUrl('venues/../secret')).rejects.toThrow();
  });
});

describe('getR2Config public media', () => {
  const env = {
    R2_ENABLED: 'true',
    R2_ACCOUNT_ID: 'a',
    R2_ACCESS_KEY_ID: 'b',
    R2_SECRET_ACCESS_KEY: 'c',
    R2_BUCKET: 'private',
  };

  it('is off by default', () => {
    expect(getR2Config(env)?.publicMedia).toBeNull();
  });

  it('reads the public bucket and trims trailing slashes', () => {
    expect(
      getR2Config({
        ...env,
        R2_PUBLIC_BUCKET: 'public',
        R2_PUBLIC_BASE_URL: 'https://media.example.test//',
      })?.publicMedia,
    ).toEqual({ bucket: 'public', baseUrl: 'https://media.example.test' });
  });

  it('requires both public settings together', () => {
    expect(() => getR2Config({ ...env, R2_PUBLIC_BUCKET: 'public' })).toThrow(
      'must be set together',
    );
  });

  it('requires an https URL', () => {
    expect(() =>
      getR2Config({
        ...env,
        R2_PUBLIC_BUCKET: 'public',
        R2_PUBLIC_BASE_URL: 'http://media.example.test',
      }),
    ).toThrow('https://');
  });
});
