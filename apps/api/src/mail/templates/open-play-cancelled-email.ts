import { emailLayout, escapeHtml, formatVenueDateTime } from './layout';
import type { EmailTemplate } from './types';
export function openPlayCancelledEmail(input: {
  venueName: string;
  courtName: string;
  startsAt: string;
  timezone: string;
}): EmailTemplate {
  const detail = `${input.venueName} · ${input.courtName} · ${formatVenueDateTime(input.startsAt, input.timezone)}`;
  return {
    subject: `Open Play cancelled · ${input.venueName}`,
    html: emailLayout(
      'Open Play cancelled',
      `<p>Your Open Play game has been cancelled.</p><p>${escapeHtml(detail)}</p>`,
    ),
    text: `Your Open Play game has been cancelled.\n${detail}`,
  };
}
