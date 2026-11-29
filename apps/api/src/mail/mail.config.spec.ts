import { buildSender, getMailMode } from './mail.config';

describe('mail configuration', () => {
  it('selects console, sandbox, or live mode from key and domain', () => {
    expect(getMailMode({})).toBe('console');
    expect(getMailMode({ RESEND_API_KEY: 'key' })).toBe('sandbox');
    expect(
      getMailMode({ RESEND_API_KEY: 'key', MAIL_FROM_DOMAIN: 'mail.test' }),
    ).toBe('live');
    expect(getMailMode({ RESEND_API_KEY: '  ' })).toBe('console');
  });

  it('builds platform and venue senders for sandbox and live mode', () => {
    expect(buildSender('sandbox', undefined, {})).toEqual({
      from: '"RallyHub" <onboarding@resend.dev>',
    });
    expect(
      buildSender(
        'sandbox',
        { name: 'The Baseline Club', email: 'hello@example.test' },
        {},
      ),
    ).toEqual({
      from: '"The Baseline Club via RallyHub" <onboarding@resend.dev>',
      replyTo: 'hello@example.test',
    });
    expect(
      buildSender('live', undefined, { MAIL_FROM_DOMAIN: 'mail.example.test' }),
    ).toEqual({ from: '"RallyHub" <no-reply@mail.example.test>' });
    expect(
      buildSender(
        'live',
        { name: 'Court "One"', email: null },
        { MAIL_FROM_DOMAIN: 'mail.example.test' },
      ),
    ).toEqual({
      from: '"Court \\"One\\" via RallyHub" <bookings@mail.example.test>',
    });
  });
});
