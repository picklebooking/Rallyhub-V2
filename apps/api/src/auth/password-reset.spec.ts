import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import type { PrismaClient } from '../generated/prisma/client';
import type { MailMessage, MailSendResult } from '../mail/mail.service';
import { createAuth, getTurnstilePlugins } from './auth';

const envKeys = [
  'BETTER_AUTH_SECRET',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'TURNSTILE_SECRET_KEY',
  'BETTER_AUTH_URL',
] as const;
const initialEnv = new Map(envKeys.map((key) => [key, process.env[key]]));

describe('password reset with the installed Better Auth memory adapter', () => {
  beforeEach(() => {
    process.env.BETTER_AUTH_SECRET =
      'password-reset-test-only-secret-at-least-32-characters';
    process.env.GOOGLE_CLIENT_ID = 'test-client';
    process.env.GOOGLE_CLIENT_SECRET = 'test-secret';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';
    delete process.env.TURNSTILE_SECRET_KEY;
  });
  afterEach(() => {
    jest.restoreAllMocks();
    for (const [key, value] of initialEnv) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  function setup() {
    const db: Record<string, Record<string, unknown>[]> = {
      user: [],
      account: [],
      session: [],
      verification: [],
    };
    const messages: MailMessage[] = [];
    const send = jest.fn((message: MailMessage): Promise<MailSendResult> => {
      messages.push(message);
      return Promise.resolve({ status: 'sent' });
    });
    const update = jest.fn(
      async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { emailVerified: boolean };
      }) => {
        const user = db.user.find((row) => row.id === where.id);
        if (!user) throw new Error('Unknown user');
        Object.assign(user, data);
        return Promise.resolve(user);
      },
    );
    const options = createAuth(
      { user: { update } } as unknown as PrismaClient,
      { send },
    ).options;
    const auth = betterAuth({
      ...options,
      database: memoryAdapter(db),
      plugins: [],
      rateLimit: { enabled: false },
      emailVerification: { sendOnSignUp: false },
    });
    const request = (email: string) =>
      auth.api.requestPasswordReset({
        body: { email, redirectTo: '/reset-password' },
      });
    const signup = () =>
      auth.api.signUpEmail({
        body: {
          name: 'Player',
          email: 'player@example.test',
          password: 'old-password',
        },
      });
    const token = () => {
      const link = messages.at(-1)?.text.match(/https?:\/\/\S+/)?.[0];
      if (!link) throw new Error('Reset mail not received');
      return new URL(link).pathname.split('/').at(-1)!;
    };
    return { auth, db, send, messages, update, request, signup, token };
  }

  it('awaits mail, sends once only for a known account and returns the same body', async () => {
    const f = setup();
    await f.signup();
    const unknown = await f.request('unknown@example.test');
    expect(f.messages).toHaveLength(0);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    f.send.mockImplementationOnce(async (message) => {
      f.messages.push(message);
      await gate;
      return { status: 'sent' };
    });
    let finished = false;
    const pending = f.request('player@example.test').then((value) => {
      finished = true;
      return value;
    });
    for (let n = 0; n < 20 && f.messages.length === 0; n++)
      await new Promise((resolve) => setImmediate(resolve));
    expect(f.messages).toHaveLength(1);
    expect(finished).toBe(false);
    release();
    expect(await pending).toEqual(unknown);
    expect(f.messages[0].subject).toBe('Reset your RallyHub password');
  });

  it('revokes sessions, verifies the token user, and rejects reuse', async () => {
    const f = setup();
    const created = await f.signup();
    expect(f.db.session.length).toBeGreaterThan(0);
    await f.request('player@example.test');
    const token = f.token();
    const verification = f.db.verification.find(
      (row) => row.identifier === `reset-password:${token}`,
    )!;
    const remaining =
      new Date(verification.expiresAt as Date).getTime() - Date.now();
    expect(remaining).toBeGreaterThan(3_590_000);
    expect(remaining).toBeLessThanOrEqual(3_600_000);
    await f.auth.api.resetPassword({
      body: { token, newPassword: 'new-password' },
    });
    expect(f.db.session).toHaveLength(0);
    expect(f.update).toHaveBeenCalledWith({
      where: { id: created.user.id },
      data: { emailVerified: true },
    });
    expect(f.db.user[0].emailVerified).toBe(true);
    await expect(
      f.auth.api.resetPassword({
        body: { token, newPassword: 'another-password' },
      }),
    ).rejects.toMatchObject({ body: { code: 'INVALID_TOKEN' } });
    const signedIn = await f.auth.api.signInEmail({
      body: { email: 'player@example.test', password: 'new-password' },
    });
    expect(signedIn.user.id).toBe(created.user.id);
  });

  it('rejects expired or missing tokens without changing credentials', async () => {
    const f = setup();
    await f.signup();
    await f.request('player@example.test');
    const token = f.token();
    f.db.verification.find(
      (row) => row.identifier === `reset-password:${token}`,
    )!.expiresAt = new Date(0);
    for (const value of [token, undefined])
      await expect(
        f.auth.api.resetPassword({
          body: { token: value, newPassword: 'new-password' },
        }),
      ).rejects.toMatchObject({ body: { code: 'INVALID_TOKEN' } });
    expect(f.update).not.toHaveBeenCalled();
  });

  it('returns success for thrown or failed mail and logs no token', async () => {
    const f = setup();
    await f.signup();
    const log = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    const unknown = await f.request('unknown@example.test');
    f.send.mockRejectedValueOnce(
      new Error('provider failed with confidential payload'),
    );
    expect(await f.request('player@example.test')).toEqual(unknown);
    f.send.mockResolvedValueOnce({ status: 'failed' });
    expect(await f.request('player@example.test')).toEqual(unknown);
    expect(log).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(log.mock.calls)).not.toContain('confidential');
  });

  it('keeps a successful password change when the verified update fails', async () => {
    const f = setup();
    await f.signup();
    await f.request('player@example.test');
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    f.update.mockRejectedValueOnce(new Error('database unavailable'));
    await expect(
      f.auth.api.resetPassword({
        body: { token: f.token(), newPassword: 'new-password' },
      }),
    ).resolves.toEqual({ status: true });
    await expect(
      f.auth.api.signInEmail({
        body: { email: 'player@example.test', password: 'new-password' },
      }),
    ).resolves.toHaveProperty('user');
  });

  it('adds credentials to a Google-only account without creating another user', async () => {
    const f = setup();
    const created = await f.signup();
    Object.assign(f.db.account[0], {
      providerId: 'google',
      accountId: 'google-account',
      password: null,
    });
    await f.request('player@example.test');
    await f.auth.api.resetPassword({
      body: { token: f.token(), newPassword: 'new-password' },
    });
    expect(f.db.user).toHaveLength(1);
    expect(
      f.db.account.filter((row) => row.providerId === 'credential'),
    ).toHaveLength(1);
    expect(
      f.db.account.find((row) => row.providerId === 'credential')?.userId,
    ).toBe(created.user.id);
  });

  it('the captcha plugin rejects missing or invalid tokens and accepts a verified token', async () => {
    const f = setup();
    await f.signup();
    const protectedAuth = betterAuth({
      ...f.auth.options,
      plugins: getTurnstilePlugins({ TURNSTILE_SECRET_KEY: 'test-secret' }),
    });
    const request = (token?: string) =>
      protectedAuth.handler(
        new Request('http://localhost:3000/api/auth/request-password-reset', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: 'http://localhost:3000',
            ...(token ? { 'x-captcha-response': token } : {}),
          },
          body: JSON.stringify({
            email: 'player@example.test',
            redirectTo: '/reset-password',
          }),
        }),
      );
    expect((await request()).status).toBe(400);
    const fetch = jest.spyOn(globalThis, 'fetch');
    fetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: false }), {
        headers: { 'content-type': 'application/json' },
      }),
    );
    expect((await request('invalid')).status).toBe(403);
    fetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), {
        headers: { 'content-type': 'application/json' },
      }),
    );
    expect((await request('valid')).status).toBe(200);
    expect(f.messages).toHaveLength(1);
  });
});
