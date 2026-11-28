import { Module, VersioningType, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { Server } from 'node:http';
import request from 'supertest';
import { devToolsImports } from './dev-tools.module';
import { StorageModule } from '../storage/storage.module';
import { StorageService } from '../storage/storage.service';
import { qrKey } from '../storage/storage.rules';

describe('Development upload route registration', () => {
  const originalEnv = process.env.NODE_ENV;
  let app: INestApplication;
  afterEach(async () => {
    await app?.close();
    if (originalEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalEnv;
  });
  async function create(mode: 'production' | 'test') {
    process.env.NODE_ENV = mode;
    class Root {}
    Module({ imports: [StorageModule, ...devToolsImports(mode)] })(Root);
    app = await NestFactory.create(Root, { bodyParser: false, logger: false });
    app.enableVersioning({ type: VersioningType.URI });
    await app.listen(0, '127.0.0.1');
  }
  it('production has no dev route and returns 404', async () => {
    await create('production');
    expect(devToolsImports('production')).toHaveLength(0);
    await request(app.getHttpServer() as Server)
      .put('/v1/dev/uploads/anything')
      .send('x')
      .expect(404);
  });
  it('non-production requires a scoped key, matching type/size and signed token', async () => {
    await create('test');
    const { uploadUrl } = await app
      .get(StorageService)
      .createUploadUrl(qrKey('venue', 'png'), 'image/png', 2);
    const path = uploadUrl.replace('/api/backend', '');
    await request(app.getHttpServer() as Server)
      .put(path)
      .set('Content-Type', 'application/pdf')
      .send(Buffer.alloc(2))
      .expect(400);
    await request(app.getHttpServer() as Server)
      .put(path)
      .set('Content-Type', 'image/png')
      .send(Buffer.alloc(3))
      .expect(400);
    await request(app.getHttpServer() as Server)
      .put('/v1/dev/uploads/other%2Fkey?token=bad')
      .set('Content-Type', 'image/png')
      .send(Buffer.alloc(2))
      .expect(400);
    await request(app.getHttpServer() as Server)
      .put(path)
      .set('Content-Type', 'image/png')
      .send(Buffer.alloc(2))
      .expect(204);
  });
});
