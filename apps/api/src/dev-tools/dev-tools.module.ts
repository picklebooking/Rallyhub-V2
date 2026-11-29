import {
  Module,
  type MiddlewareConsumer,
  type NestModule,
} from '@nestjs/common';
import { raw } from 'express';
import { StorageModule } from '../storage/storage.module';
import { MAX_PROOF_BYTES } from '../storage/storage.rules';
import { DevUploadsController } from './dev-uploads.controller';

@Module({ imports: [StorageModule], controllers: [DevUploadsController] })
export class DevToolsModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(raw({ type: () => true, limit: MAX_PROOF_BYTES }))
      .forRoutes(DevUploadsController);
  }
}
export function devToolsImports(
  nodeEnv = process.env.NODE_ENV,
): (typeof DevToolsModule)[] {
  return nodeEnv === 'production' ? [] : [DevToolsModule];
}
