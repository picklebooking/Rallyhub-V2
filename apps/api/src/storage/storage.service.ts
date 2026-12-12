export abstract class StorageService {
  abstract createUploadUrl(
    key: string,
    contentType: string,
    sizeBytes: number,
  ): Promise<{ uploadUrl: string; expiresInSeconds: number }>;
  abstract createDownloadUrl(
    key: string,
  ): Promise<{ url: string; expiresInSeconds: number }>;
  /**
   * A link for media that anyone may view (venue photos). It is permanent when
   * public media hosting is configured, and a short-lived signed link otherwise.
   */
  abstract publicUrl(key: string): Promise<string>;
  /** A stable, anonymously readable public-media URL, never a signed capability. */
  abstract permanentUrl(key: string): string | null;
  abstract headObject(
    key: string,
  ): Promise<{ sizeBytes: number; contentType: string } | null>;
  abstract deleteObject(key: string): Promise<void>;
}
