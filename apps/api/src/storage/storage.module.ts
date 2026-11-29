import { Module } from '@nestjs/common';
import { getR2Config, type StorageEnv } from '../config/storage.config';
import { StorageService } from './storage.service';
import { FakeStorageService } from './fake-storage.service';
import { R2StorageService } from './r2-storage.service';
import { UnconfiguredStorageService } from './unconfigured-storage.service';

export function createStorageService(
  env: StorageEnv = process.env,
): StorageService {
  const config = getR2Config(env);
  if (config) return new R2StorageService(config);
  return env.NODE_ENV === 'production'
    ? new UnconfiguredStorageService()
    : new FakeStorageService();
}
@Module({
  providers: [
    { provide: StorageService, useFactory: () => createStorageService() },
  ],
  exports: [StorageService],
})
export class StorageModule {}
