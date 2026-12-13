import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { R2Config } from '../config/storage.config';
import { StorageService } from './storage.service';
import {
  STORAGE_URL_SECONDS,
  validateStorageKey,
  validateDownloadKey,
  validateUpload,
  isPublicMediaKey,
} from './storage.rules';

export class R2StorageService extends StorageService {
  private readonly client: S3Client;
  constructor(private readonly config: R2Config) {
    super();
    this.client = new S3Client({
      region: 'auto',
      // The browser supplies the body later; do not sign an empty-body checksum.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }
  /** Venue photos live in the public bucket when one is configured. */
  private bucketFor(key: string): string {
    const media = this.config.publicMedia;
    return media && isPublicMediaKey(key) ? media.bucket : this.config.bucket;
  }
  async createUploadUrl(
    key: string,
    contentType: string,
    sizeBytes: number,
  ): Promise<{ uploadUrl: string; expiresInSeconds: number }> {
    validateStorageKey(key);
    validateUpload(contentType, sizeBytes);
    const command = new PutObjectCommand({
      Bucket: this.bucketFor(key),
      Key: key,
      ContentType: contentType,
      ContentLength: sizeBytes,
    });
    return {
      uploadUrl: await getSignedUrl(this.client, command, {
        expiresIn: STORAGE_URL_SECONDS,
        signableHeaders: new Set(['content-type', 'content-length']),
      }),
      expiresInSeconds: STORAGE_URL_SECONDS,
    };
  }
  async createDownloadUrl(
    key: string,
  ): Promise<{ url: string; expiresInSeconds: number }> {
    validateDownloadKey(key);
    return {
      url: await getSignedUrl(
        this.client,
        new GetObjectCommand({ Bucket: this.bucketFor(key), Key: key }),
        { expiresIn: STORAGE_URL_SECONDS },
      ),
      expiresInSeconds: STORAGE_URL_SECONDS,
    };
  }
  async publicUrl(key: string): Promise<string> {
    return this.permanentUrl(key) ?? (await this.createDownloadUrl(key)).url;
  }
  permanentUrl(key: string): string | null {
    const media = this.config.publicMedia;
    if (media && isPublicMediaKey(key)) {
      validateDownloadKey(key);
      return `${media.baseUrl}/${key}`;
    }
    return null;
  }
  async headObject(
    key: string,
  ): Promise<{ sizeBytes: number; contentType: string } | null> {
    validateStorageKey(key);
    try {
      const object = await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucketFor(key), Key: key }),
      );
      return {
        sizeBytes: object.ContentLength ?? 0,
        contentType: object.ContentType ?? '',
      };
    } catch (error: unknown) {
      if (
        error instanceof S3ServiceException &&
        error.$metadata.httpStatusCode === 404
      )
        return null;
      throw error;
    }
  }
  async deleteObject(key: string): Promise<void> {
    validateStorageKey(key);
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucketFor(key), Key: key }),
    );
  }
}
