import { emailLayout, escapeHtml } from './layout';
import type { EmailTemplate } from './types';

export function resetPasswordEmail(input: {
  name: string;
  url: string;
}): EmailTemplate {
  return {
    subject: 'Reset your RallyHub password',
    html: emailLayout(
      'Reset your password',
      `<p>Hi ${escapeHtml(input.name)},</p><p>Use this link to choose a new password. It works for one hour.</p><p><a href="${escapeHtml(input.url)}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    ),
    text: `Hi ${input.name},\n\nUse this link to choose a new password. It works for one hour.\n\n${input.url}\n\nIf you did not request this, you can ignore this email.`,
  };
}
