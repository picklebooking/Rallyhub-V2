import { jest } from '@jest/globals';
import type {
  MailTransportMessage,
  MailTransportResult,
} from './mail.transport';
import type { ResendClientFactory } from './resend-mail.transport';
import { ResendMailTransport } from './resend-mail.transport';

const message: MailTransportMessage = {
  from: '"RallyHub" <no-reply@example.test>',
  to: 'player@example.test',
  subject: 'Hello',
  html: '<p>Hello</p>',
  text: 'Hello',
};

describe('ResendMailTransport', () => {
  const originalApiKey = process.env.RESEND_API_KEY;
  let factory: jest.MockedFunction<ResendClientFactory>;
  let transport: ResendMailTransport;
  let send: jest.MockedFunction<
    (email: MailTransportMessage) => Promise<{
      data: { id: string } | null;
      error: { message: string } | null;
    }>
  >;

  beforeEach(() => {
    process.env.RESEND_API_KEY = 'resend-test-key';
    send = jest.fn((email: MailTransportMessage) => {
      void email;
      return Promise.resolve({ data: { id: 'email-id' }, error: null });
    });
    factory = jest.fn((apiKey: string) => {
      void apiKey;
      return { emails: { send } };
    });
    transport = new ResendMailTransport(factory);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalApiKey;
  });

  it('sends with the configured API key and complete text/HTML content', async () => {
    await expect(transport.send(message)).resolves.toEqual<MailTransportResult>(
      { status: 'sent' },
    );
    expect(factory).toHaveBeenCalledWith('resend-test-key');
    expect(send).toHaveBeenCalledWith(message);
  });

  it('returns failed when Resend returns an error', async () => {
    send.mockResolvedValue({
      data: null,
      error: { message: 'invalid recipient' },
    });
    await expect(transport.send(message)).resolves.toEqual({
      status: 'failed',
    });
  });

  it('returns failed without constructing a client when the key is missing', async () => {
    delete process.env.RESEND_API_KEY;
    await expect(transport.send(message)).resolves.toEqual({
      status: 'failed',
    });
    expect(factory).not.toHaveBeenCalled();
  });

  it('catches a synchronous factory or SDK error', async () => {
    factory.mockImplementation(() => {
      throw new Error('SDK construction failed');
    });
    await expect(transport.send(message)).resolves.toEqual({
      status: 'failed',
    });
  });
});
