import { R2StorageService } from './r2-storage.service';
import { qrKey } from './storage.rules';

describe('R2 signed URLs', () => {
  it('signs content-type and content-length on the 5-minute PUT URL', async () => {
    const storage = new R2StorageService({
      accountId: 'test-account',
      accessKeyId: 'test-access',
      secretAccessKey: 'test-secret',
      bucket: 'private-test',
      publicMedia: null,
    });
    const response = await storage.createUploadUrl(
      qrKey('venue', 'png'),
      'image/png',
      42,
    );
    const url = new URL(response.uploadUrl);
    const headers = url.searchParams.get('X-Amz-SignedHeaders')!.split(';');
    expect(headers).toContain('content-type');
    expect(headers).toContain('content-length');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    expect(response.expiresInSeconds).toBe(300);
    expect(url.searchParams.has('x-amz-checksum-crc32')).toBe(false);
  });
});
