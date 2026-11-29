import { emailLayout, escapeHtml } from './layout';
import type { EmailTemplate } from './types';

export function verificationEmail(input: {
  name: string;
  url: string;
}): EmailTemplate {
  const name = escapeHtml(input.name);
  const url = escapeHtml(input.url);
  return {
    subject: 'Verify your RallyHub email',
    html: emailLayout(
      'Verify your email',
      `<p>Hi ${name},</p><p>Confirm your email address to finish setting up your RallyHub account.</p><p><a href="${url}">Verify your email</a></p><p>If the button does not work, copy this link:</p><p>${url}</p>`,
    ),
    text: `Hi ${input.name},\n\nConfirm your email address to finish setting up your RallyHub account.\n\nVerify your email: ${input.url}`,
  };
}
