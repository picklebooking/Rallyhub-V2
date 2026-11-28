import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  NotFoundException,
  Param,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import type { Response } from 'express';
import { FakeStorageService } from '../storage/fake-storage.service';
import { StorageService } from '../storage/storage.service';

@Controller({ path: 'dev/uploads', version: '1' })
@AllowAnonymous()
export class DevUploadsController {
  constructor(private readonly storage: StorageService) {}
  @Put(':key')
  @HttpCode(204)
  upload(
    @Param('key') key: string,
    @Query('token') token: string,
    @Headers('content-type') contentType: string,
    @Body() body: unknown,
  ): void {
    const storage = this.fake();
    if (!Buffer.isBuffer(body))
      throw new BadRequestException('An image body is required');
    storage.acceptUpload(key, token, contentType, body);
  }
  @Get(':key')
  download(
    @Param('key') key: string,
    @Query('token') token: string,
    @Res() res: Response,
  ): void {
    const object = this.fake().download(key, token);
    res.setHeader('Cache-Control', 'private, no-store');
    res.type(object.contentType).send(object.data);
  }
  private fake(): FakeStorageService {
    if (
      process.env.NODE_ENV === 'production' ||
      !(this.storage instanceof FakeStorageService)
    )
      throw new NotFoundException();
    return this.storage;
  }
}
