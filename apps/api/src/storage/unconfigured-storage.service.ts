import { ServiceUnavailableException } from '@nestjs/common';
import { StorageService } from './storage.service';

export class UnconfiguredStorageService extends StorageService {
  permanentUrl(_key: string): string | null {
    return null;
  }
  createUploadUrl(): Promise<never> {
    return Promise.reject(
      new ServiceUnavailableException('Uploads are not configured'),
    );
  }
  createDownloadUrl(): Promise<never> {
    return Promise.reject(
      new ServiceUnavailableException('Uploads are not configured'),
    );
  }
  publicUrl(): Promise<never> {
    return Promise.reject(
      new ServiceUnavailableException('Uploads are not configured'),
    );
  }
  headObject(): Promise<never> {
    return Promise.reject(
      new ServiceUnavailableException('Uploads are not configured'),
    );
  }
  deleteObject(): Promise<never> {
    return Promise.reject(
      new ServiceUnavailableException('Uploads are not configured'),
    );
  }
}
