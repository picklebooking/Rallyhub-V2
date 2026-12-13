import { emailLayout, escapeHtml } from './layout';
import type { EmailTemplate } from './types';
export function teamInviteEmail(input: {
  venueName: string;
  businessName: string;
  role: 'OWNER' | 'STAFF';
  url: string;
}): EmailTemplate {
  const scope =
    input.role === 'OWNER'
      ? `${input.businessName} as an owner (the whole business)`
      : `${input.venueName} as staff`;
  return {
    subject: `Team invitation · ${input.businessName}`,
    html: emailLayout(
      'You are invited',
      `<p>You have been invited to ${escapeHtml(scope)}.</p><p><a href="${escapeHtml(input.url)}">Accept invitation</a></p><p>This link expires in 7 days.</p>`,
    ),
    text: `You have been invited to ${scope}.\nAccept: ${input.url}\nThis link expires in 7 days.`,
  };
}
