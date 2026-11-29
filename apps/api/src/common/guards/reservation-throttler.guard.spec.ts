import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ThrottlerException, ThrottlerStorageService } from '@nestjs/throttler';
import {
  ReservationProofUploadThrottlerGuard,
  ReservationCreateThrottlerGuard,
} from './reservation-throttler.guard';

class Controller {
  create(): void {}
}
function context(userId: string): ExecutionContext {
  const req = {
    ip: '203.0.113.1',
    headers: {},
    session: { user: { id: userId } },
  };
  return {
    getHandler: () => Controller.prototype.create,
    getClass: () => Controller,
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({ header: () => undefined }),
    }),
  } as unknown as ExecutionContext;
}
describe('Reservation per-user throttlers', () => {
  const storages: ThrottlerStorageService[] = [];
  const originalMinute = process.env.RESERVATION_PROOF_UPLOAD_RATE_LIMIT_MAX;
  const originalHour =
    process.env.RESERVATION_PROOF_UPLOAD_HOURLY_RATE_LIMIT_MAX;
  afterEach(() => {
    for (const store of storages.splice(0)) store.onApplicationShutdown();
    if (originalMinute === undefined)
      delete process.env.RESERVATION_PROOF_UPLOAD_RATE_LIMIT_MAX;
    else process.env.RESERVATION_PROOF_UPLOAD_RATE_LIMIT_MAX = originalMinute;
    if (originalHour === undefined)
      delete process.env.RESERVATION_PROOF_UPLOAD_HOURLY_RATE_LIMIT_MAX;
    else
      process.env.RESERVATION_PROOF_UPLOAD_HOURLY_RATE_LIMIT_MAX = originalHour;
  });
  it('uses session user ID with an IP fallback', async () => {
    const store = new ThrottlerStorageService();
    storages.push(store);
    const guard = new ReservationCreateThrottlerGuard(
      { throttlers: [] },
      store,
      new Reflector(),
    );
    await guard.onModuleInit();
    expect(
      await guard.getTracker({ ip: 'same', session: { user: { id: 'u1' } } }),
    ).toBe('user:u1');
    expect(await guard.getTracker({ ip: 'same', session: null })).toBe(
      'ip:same',
    );
  });
  it('enforces the hourly upload budget independently of the minute budget and other users', async () => {
    process.env.RESERVATION_PROOF_UPLOAD_RATE_LIMIT_MAX = '100';
    process.env.RESERVATION_PROOF_UPLOAD_HOURLY_RATE_LIMIT_MAX = '3';
    const store = new ThrottlerStorageService();
    storages.push(store);
    const guard = new ReservationProofUploadThrottlerGuard(
      { throttlers: [] },
      store,
      new Reflector(),
    );
    await guard.onModuleInit();
    for (let i = 0; i < 3; i++)
      await expect(guard.canActivate(context('u1'))).resolves.toBe(true);
    await expect(guard.canActivate(context('u1'))).rejects.toBeInstanceOf(
      ThrottlerException,
    );
    await expect(guard.canActivate(context('u2'))).resolves.toBe(true);
  });
});
