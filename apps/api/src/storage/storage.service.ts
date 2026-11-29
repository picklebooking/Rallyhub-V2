export abstract class StorageService {
  abstract createUploadUrl(
    key: string,
    contentType: string,
    sizeBytes: number,
  ): Promise<{ uploadUrl: string; expiresInSeconds: number }>;
  abstract createDownloadUrl(
    key: string,
  ): Promise<{ url: string; expiresInSeconds: number }>;
  abstract headObject(
    key: string,
  ): Promise<{ sizeBytes: number; contentType: string } | null>;
  abstract deleteObject(key: string): Promise<void>;
}
