import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import type {
  MailTransport,
  MailTransportMessage,
  MailTransportResult,
} from './mail.transport';
import { UnavailableMailTransport } from './unavailable-mail.transport';
import { MailService, MAIL_SEND_TIMEOUT_MS } from './mail.service';

class FakeMailTransport implements MailTransport {
  readonly messages: MailTransportMessage[] = [];
  result: MailTransportResult = { status: 'sent' };
  error: Error | null = null;
  pending: Promise<MailTransportResult> | null = null;

  async send(message: MailTransportMessage): Promise<MailTransportResult> {
    this.messages.push(message);
    if (this.error) throw this.error;
    if (this.pending) return this.pending;
    return this.result;
  }
}

const ENV_KEYS = [
  'RESEND_API_KEY',
  'MAIL_FROM_DOMAIN',
  'MAIL_SANDBOX_TO',
  'EMAIL_VERIFICATION_REQUIRED',
] as const;

describe('MailService', () => {
  const originalEnv = new Map<string, string | undefined>();
  let transport: FakeMailTransport;
  let service: MailService;

  beforeEach(() => {
    for (const key of ENV_KEYS) originalEnv.set(key, process.env[key]);
    for (const key of ENV_KEYS) delete process.env[key];
    transport = new FakeMailTransport();
    service = new MailService(transport);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    for (const key of ENV_KEYS) {
      const original = originalEnv.get(key);
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    }
    originalEnv.clear();
  });

  const message = {
    to: 'player@example.test',
    subject: 'Reservation received',
    html: '<p>Reserved</p>',
    text: 'Reserved',
  };

  it('logs full mail only in console mode and never sends it', async () => {
    const log = jest
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => {});
    await expect(service.send(message)).resolves.toEqual({ status: 'logged' });
    expect(transport.messages).toHaveLength(0);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('development only'),
    );
    expect(log).toHaveBeenCalledWith(expect.stringContaining(message.text));
  });

  it('redirects sandbox mail and labels the intended recipient', async () => {
    process.env.RESEND_API_KEY = 'resend-key';
    process.env.MAIL_SANDBOX_TO = 'owner@example.test';
    const result = await service.send({
      ...message,
      venue: { name: 'The Baseline Club', email: 'venue@example.test' },
    });
    expect(result).toEqual({ status: 'sent' });
    expect(transport.messages).toEqual([
      {
        from: '"The Baseline Club via RallyHub" <onboarding@resend.dev>',
        replyTo: 'venue@example.test',
        to: 'owner@example.test',
        subject: '[for player@example.test] Reservation received',
        html: message.html,
        text: message.text,
      },
    ]);
  });

  it('skips sandbox mail when MAIL_SANDBOX_TO is unset', async () => {
    process.env.RESEND_API_KEY = 'resend-key';
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    await expect(service.send(message)).resolves.toEqual({
      status: 'skipped',
    });
    expect(transport.messages).toHaveLength(0);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('MAIL_SANDBOX_TO'),
    );
  });

  it('sends live mail to the player and always includes a text part', async () => {
    process.env.RESEND_API_KEY = 'resend-key';
    process.env.MAIL_FROM_DOMAIN = 'mail.example.test';
    await expect(service.send(message)).resolves.toEqual({ status: 'sent' });
    expect(transport.messages[0]).toEqual({
      from: '"RallyHub" <no-reply@mail.example.test>',
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
  });

  it('turns provider errors into failed results without throwing', async () => {
    process.env.RESEND_API_KEY = 'resend-key';
    process.env.MAIL_SANDBOX_TO = 'owner@example.test';
    transport.error = new Error('provider unavailable');
    await expect(service.send(message)).resolves.toEqual({ status: 'failed' });
  });

  it('times out a hung provider without throwing', async () => {
    process.env.RESEND_API_KEY = 'resend-key';
    process.env.MAIL_SANDBOX_TO = 'owner@example.test';
    transport.pending = new Promise<MailTransportResult>(() => {});
    jest.useFakeTimers();
    const pending = service.send(message);
    await jest.advanceTimersByTimeAsync(MAIL_SEND_TIMEOUT_MS);
    await expect(pending).resolves.toEqual({ status: 'failed' });
  });

  it('warns at startup if verification is required outside live mode', () => {
    process.env.EMAIL_VERIFICATION_REQUIRED = 'true';
    process.env.RESEND_API_KEY = 'resend-key';
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    service.onModuleInit();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('EMAIL_VERIFICATION_REQUIRED'),
    );
  });

  it('does not warn for required verification in live mode', () => {
    process.env.EMAIL_VERIFICATION_REQUIRED = 'true';
    process.env.RESEND_API_KEY = 'resend-key';
    process.env.MAIL_FROM_DOMAIN = 'mail.example.test';
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    service.onModuleInit();
    expect(warn).not.toHaveBeenCalled();
  });

  it('the default unavailable transport logs once and returns failed', async () => {
    const error = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    const unavailable = new UnavailableMailTransport();
    await expect(
      unavailable.send({
        from: '"RallyHub" <no-reply@localhost>',
        ...message,
      }),
    ).resolves.toEqual({ status: 'failed' });
    await unavailable.send({
      from: '"RallyHub" <no-reply@localhost>',
      ...message,
    });
    expect(error).toHaveBeenCalledTimes(1);
  });
});
