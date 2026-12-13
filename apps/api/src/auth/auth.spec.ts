import type { PrismaClient } from '../generated/prisma/client';
import { MailService } from '../mail/mail.service';
import type {
  MailTransport,
  MailTransportMessage,
} from '../mail/mail.transport';
import {
  createAuth,
  getAuthErrorURL,
  getGoogleProviderConfig,
  getTurnstilePlugins,
} from './auth';

describe('getGoogleProviderConfig', () => {
  const initialClientId = process.env.GOOGLE_CLIENT_ID;
  const initialClientSecret = process.env.GOOGLE_CLIENT_SECRET;

  afterEach(() => {
    if (initialClientId === undefined) {
      delete process.env.GOOGLE_CLIENT_ID;
    } else {
      process.env.GOOGLE_CLIENT_ID = initialClientId;
    }

    if (initialClientSecret === undefined) {
      delete process.env.GOOGLE_CLIENT_SECRET;
    } else {
      process.env.GOOGLE_CLIENT_SECRET = initialClientSecret;
    }
  });

  it('throws when Google OAuth is not configured', () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;

    expect(() => getGoogleProviderConfig()).toThrow(
      'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required',
    );
  });

  it('rejects a partial Google credential pair', () => {
    process.env.GOOGLE_CLIENT_ID = 'google-client-id';
    delete process.env.GOOGLE_CLIENT_SECRET;

    expect(() => getGoogleProviderConfig()).toThrow(
      'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required',
    );
  });

  it('returns the provider credentials when both values are configured', () => {
    process.env.GOOGLE_CLIENT_ID = 'google-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'google-client-secret';

    expect(getGoogleProviderConfig()).toEqual({
      clientId: 'google-client-id',
      clientSecret: 'google-client-secret',
    });
  });
});

describe('createAuth rate limiting', () => {
  const managedEnv = [
    'BETTER_AUTH_SECRET',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'AUTH_IP_ADDRESS_HEADER',
  ];
  const initialEnv = Object.fromEntries(
    managedEnv.map((name) => [name, process.env[name]]),
  );

  beforeEach(() => {
    process.env.BETTER_AUTH_SECRET =
      'auth-spec-test-only-secret-at-least-32-characters';
    process.env.GOOGLE_CLIENT_ID = 'google-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'google-client-secret';
    delete process.env.AUTH_IP_ADDRESS_HEADER;
  });

  afterEach(() => {
    for (const [name, value] of Object.entries(initialEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  function build(): ReturnType<typeof createAuth> {
    return createAuth({} as PrismaClient, {
      send: () => Promise.resolve({ status: 'logged' }),
    });
  }

  it('turns the limiter on with the sign-in and sign-up rules', () => {
    const { rateLimit } = build().options;

    expect(rateLimit?.enabled).toBe(true);
    expect(rateLimit?.customRules?.['/sign-in/*']).toEqual({
      window: 60,
      max: 5,
    });
  });

  it('reads the client IP from the configured header', () => {
    process.env.AUTH_IP_ADDRESS_HEADER = 'x-real-ip';

    expect(build().options.advanced?.ipAddress?.ipAddressHeaders).toEqual([
      'x-real-ip',
    ]);
  });

  it('keeps the Google account-linking trust configuration', () => {
    expect(build().options.account?.accountLinking).toMatchObject({
      enabled: true,
      trustedProviders: ['google'],
    });
  });
});

describe('signup verification mail', () => {
  const managedEnv = [
    'BETTER_AUTH_SECRET',
    'BETTER_AUTH_URL',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'RESEND_API_KEY',
    'MAIL_FROM_DOMAIN',
    'MAIL_SANDBOX_TO',
  ];
  const initialEnv = Object.fromEntries(
    managedEnv.map((name) => [name, process.env[name]]),
  );

  afterEach(() => {
    for (const [name, value] of Object.entries(initialEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  it('sends the Better Auth verification link using the platform sender', async () => {
    process.env.BETTER_AUTH_SECRET =
      'auth-spec-test-only-secret-at-least-32-characters';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';
    process.env.GOOGLE_CLIENT_ID = 'google-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'google-client-secret';
    process.env.RESEND_API_KEY = 'resend-test-key';
    process.env.MAIL_FROM_DOMAIN = 'mail.example.test';
    delete process.env.MAIL_SANDBOX_TO;
    const messages: MailTransportMessage[] = [];
    const transport: MailTransport = {
      send: (message) => {
        messages.push(message);
        return Promise.resolve({ status: 'sent' });
      },
    };
    const mailService = new MailService(transport);
    const auth = createAuth({} as PrismaClient, mailService);
    const verification = auth.options.emailVerification;

    expect(verification?.sendOnSignUp).toBe(true);
    expect(verification?.autoSignInAfterVerification).toBe(true);
    expect(auth.options.emailAndPassword).toMatchObject({ enabled: true });
    expect(auth.options.onAPIError?.errorURL).toBe(
      'http://localhost:3000/auth/error',
    );

    const callback = verification?.sendVerificationEmail;
    expect(callback).toBeDefined();
    await callback?.({
      user: {
        id: 'user-id',
        name: 'Mika Player',
        email: 'mika@example.test',
        emailVerified: false,
        image: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
      url: 'http://localhost:3001/api/auth/verify-email?token=secret-token',
      token: 'secret-token',
    });

    expect(messages).toHaveLength(1);
    expect(messages[0]?.from).toBe('"RallyHub" <no-reply@mail.example.test>');
    expect(messages[0]?.to).toBe('mika@example.test');
    expect(messages[0]?.subject).toBe('Verify your RallyHub email');
    expect(messages[0]?.text).toContain(
      'http://localhost:3001/api/auth/verify-email?token=secret-token',
    );
    expect(messages[0]?.html).toContain(
      'http://localhost:3001/api/auth/verify-email?token=secret-token',
    );
  });
});

describe('getAuthErrorURL', () => {
  it('defaults to the local web auth error page', () => {
    expect(getAuthErrorURL({})).toBe('http://localhost:3000/auth/error');
  });

  it('uses the configured web origin and clears any path suffix', () => {
    expect(
      getAuthErrorURL({ BETTER_AUTH_URL: 'https://app.example.test/base/' }),
    ).toBe('https://app.example.test/auth/error');
  });
});

describe('getTurnstilePlugins', () => {
  it('is disabled when no secret key is set', () => {
    expect(getTurnstilePlugins({})).toEqual([]);
    expect(getTurnstilePlugins({ TURNSTILE_SECRET_KEY: '  ' })).toEqual([]);
  });

  it('adds the captcha plugin when a secret key is set', () => {
    const plugins = getTurnstilePlugins({
      TURNSTILE_SECRET_KEY: 'secret',
    });

    expect(plugins).toHaveLength(1);
    expect(plugins[0]?.id).toBe('captcha');
  });
});
