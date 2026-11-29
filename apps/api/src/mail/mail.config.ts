export type MailMode = 'console' | 'sandbox' | 'live';

export type MailVenue = { name: string; email: string | null };

export type MailSender = { from: string; replyTo?: string };

export function getMailMode(env: NodeJS.ProcessEnv): MailMode {
  if (!env.RESEND_API_KEY?.trim()) return 'console';
  if (!env.MAIL_FROM_DOMAIN?.trim()) return 'sandbox';
  return 'live';
}

function quoteDisplayName(value: string): string {
  const safe = value
    .replace(/[\r\n]+/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
  return `"${safe}"`;
}

export function buildSender(
  mode: MailMode,
  venue?: MailVenue,
  env: NodeJS.ProcessEnv = process.env,
): MailSender {
  const domain =
    mode === 'sandbox' ? null : env.MAIL_FROM_DOMAIN?.trim() || 'localhost';
  const address =
    mode === 'sandbox'
      ? 'onboarding@resend.dev'
      : `${venue ? 'bookings' : 'no-reply'}@${domain}`;
  const name = venue ? `${venue.name} via RallyHub` : 'RallyHub';
  return {
    from: `${quoteDisplayName(name)} <${address}>`,
    ...(venue?.email ? { replyTo: venue.email } : {}),
  };
}
