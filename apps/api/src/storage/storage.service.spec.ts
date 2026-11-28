import { jest } from '@jest/globals';
import { FakeStorageService } from './fake-storage.service';
import { createStorageService } from './storage.module';
import { receiptKey, qrKey, MAX_PROOF_BYTES } from './storage.rules';

describe('storage', () => {
  it('generates scoped keys with UUID segments', () => {
    expect(receiptKey('venue', 'reservation', 'png')).toMatch(
      /^receipts\/venue\/reservation\/[0-9a-f-]{36}\.png$/,
    );
    expect(qrKey('venue', 'jpg')).toMatch(/^qr\/venue\/[0-9a-f-]{36}\.jpg$/);
  });
  it('production without R2 returns 503 Uploads are not configured, never an in-memory fake', async () => {
    const storage = createStorageService({ NODE_ENV: 'production' });
    expect(storage).not.toBeInstanceOf(FakeStorageService);
    await expect(
      storage.createUploadUrl(qrKey('venue', 'png'), 'image/png', 1),
    ).rejects.toMatchObject({
      status: 503,
      message: 'Uploads are not configured',
    });
    await expect(storage.createDownloadUrl('key')).rejects.toMatchObject({
      status: 503,
    });
  });
  it('R2 env validation is required only when enabled', () => {
    expect(() =>
      createStorageService({ NODE_ENV: 'production' }),
    ).not.toThrow();
    expect(() => createStorageService({ R2_ENABLED: 'true' })).toThrow(
      'R2_ACCOUNT_ID',
    );
  });
  it('fake accepts only valid declared content type, length, scoped key and unexpired upload token', async () => {
    const storage = new FakeStorageService();
    const key = receiptKey('venue', 'reservation', 'png');
    const { uploadUrl } = await storage.createUploadUrl(key, 'image/png', 4);
    const token = new URL(uploadUrl, 'http://localhost').searchParams.get(
      'token',
    )!;
    expect(() =>
      storage.acceptUpload(key, token, 'application/pdf', Buffer.alloc(4)),
    ).toThrow();
    expect(() =>
      storage.acceptUpload(key, token, 'image/png', Buffer.alloc(3)),
    ).toThrow();
    expect(() =>
      storage.acceptUpload('other/key', token, 'image/png', Buffer.alloc(4)),
    ).toThrow();
    expect(() =>
      storage.acceptUpload(key, 'wrong', 'image/png', Buffer.alloc(4)),
    ).toThrow();
    storage.acceptUpload(key, token, 'image/png', Buffer.alloc(4));
    expect(await storage.headObject(key)).toEqual({
      sizeBytes: 4,
      contentType: 'image/png',
    });
    await storage.deleteObject(key);
    expect(await storage.headObject(key)).toBeNull();
  });
  it('rejects unsupported types, oversized files and unrelated prefixes before issuing a URL', async () => {
    const storage = new FakeStorageService();
    await expect(
      storage.createUploadUrl('other/key', 'image/png', 1),
    ).rejects.toThrow();
    await expect(
      storage.createUploadUrl(qrKey('venue', 'png'), 'application/pdf', 1),
    ).rejects.toThrow();
    await expect(
      storage.createUploadUrl(
        qrKey('venue', 'png'),
        'image/png',
        MAX_PROOF_BYTES + 1,
      ),
    ).rejects.toThrow();
  });
  it('rejects an expired dev upload token', async () => {
    const storage = new FakeStorageService();
    const key = qrKey('venue', 'png');
    const { uploadUrl } = await storage.createUploadUrl(key, 'image/png', 1);
    const token = new URL(uploadUrl, 'http://localhost').searchParams.get(
      'token',
    )!;
    const expired = Date.now() + 301_000;
    const clock = jest.spyOn(Date, 'now').mockReturnValue(expired);
    try {
      expect(() =>
        storage.acceptUpload(key, token, 'image/png', Buffer.alloc(1)),
      ).toThrow();
    } finally {
      clock.mockRestore();
    }
  });
  it('allows read-only demo QR placeholders, but never issues an upload URL for them', async () => {
    const storage = new FakeStorageService();
    const key = 'qr/venue/dev-placeholder.png';
    expect((await storage.createDownloadUrl(key)).url).toContain('token=');
    await expect(
      storage.createUploadUrl(key, 'image/png', 1),
    ).rejects.toThrow();
  });
});
