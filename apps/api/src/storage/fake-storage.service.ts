import { BadRequestException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { StorageService } from './storage.service';
import {
  STORAGE_URL_SECONDS,
  validateStorageKey,
  validateDownloadKey,
  validateUpload,
} from './storage.rules';

type ObjectRecord = { data: Buffer; contentType: string };
type Grant = {
  key: string;
  expiresAt: number;
  method: 'PUT' | 'GET';
  contentType?: string;
  sizeBytes?: number;
};

/** Development/test only. Signed capabilities mirror the browser-to-R2 upload flow. */
export class FakeStorageService extends StorageService {
  private readonly objects = new Map<string, ObjectRecord>();
  private readonly grants = new Map<string, Grant>();

  createUploadUrl(
    key: string,
    contentType: string,
    sizeBytes: number,
  ): Promise<{ uploadUrl: string; expiresInSeconds: number }> {
    return Promise.resolve().then(() => {
      validateStorageKey(key);
      validateUpload(contentType, sizeBytes);
      const token = this.grant({ key, method: 'PUT', contentType, sizeBytes });
      return {
        uploadUrl: `/api/backend/v1/dev/uploads/${encodeURIComponent(key)}?token=${token}`,
        expiresInSeconds: STORAGE_URL_SECONDS,
      };
    });
  }
  createDownloadUrl(
    key: string,
  ): Promise<{ url: string; expiresInSeconds: number }> {
    return Promise.resolve().then(() => {
      validateDownloadKey(key);
      const token = this.grant({ key, method: 'GET' });
      return {
        url: `/api/backend/v1/dev/uploads/${encodeURIComponent(key)}?token=${token}`,
        expiresInSeconds: STORAGE_URL_SECONDS,
      };
    });
  }

  async publicUrl(key: string): Promise<string> {
    return (await this.createDownloadUrl(key)).url;
  }

  permanentUrl(_key: string): string | null {
    return null;
  }

  headObject(
    key: string,
  ): Promise<{ sizeBytes: number; contentType: string } | null> {
    const object = this.objects.get(key);
    return Promise.resolve(
      object
        ? { sizeBytes: object.data.length, contentType: object.contentType }
        : null,
    );
  }
  deleteObject(key: string): Promise<void> {
    this.objects.delete(key);
    return Promise.resolve();
  }

  acceptUpload(
    key: string,
    token: string,
    contentType: string,
    body: Buffer,
  ): void {
    validateStorageKey(key);
    validateUpload(contentType, body.length);
    const grant = this.authorize(key, token, 'PUT');
    if (grant.contentType !== contentType || grant.sizeBytes !== body.length)
      throw new BadRequestException(
        'Upload does not match the declared content type and size',
      );
    this.objects.set(key, { data: Buffer.from(body), contentType });
    this.grants.delete(token);
  }
  download(key: string, token: string): ObjectRecord {
    validateDownloadKey(key);
    this.authorize(key, token, 'GET');
    const object = this.objects.get(key);
    if (!object) throw new NotFoundException();
    return object;
  }
  private grant(args: Omit<Grant, 'expiresAt'>): string {
    const token = randomUUID();
    this.grants.set(token, {
      ...args,
      expiresAt: Date.now() + STORAGE_URL_SECONDS * 1000,
    });
    return token;
  }
  private authorize(
    key: string,
    token: string,
    method: Grant['method'],
  ): Grant {
    const grant = this.grants.get(token);
    if (
      !grant ||
      grant.key !== key ||
      grant.method !== method ||
      grant.expiresAt <= Date.now()
    )
      throw new BadRequestException('Invalid or expired upload link');
    return grant;
  }
}
