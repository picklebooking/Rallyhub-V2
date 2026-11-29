import { emailLayout, escapeHtml, formatItems } from './layout';
import type { EmailTemplate, ReservationEmailContext } from './types';

export function paymentSubmittedVenueEmail(
  ctx: ReservationEmailContext,
): EmailTemplate {
  const items = formatItems(ctx);
  return {
    subject: `Payment submitted · ${ctx.reference}`,
    html: emailLayout(
      'Payment is waiting for review',
      `<p>${escapeHtml(ctx.playerName)} submitted payment for <strong>${escapeHtml(ctx.venue.name)}</strong>.</p><p>Reference: <strong>${escapeHtml(ctx.reference)}</strong></p>${items.html}<p>Total: ${escapeHtml(ctx.total)}</p>`,
    ),
    text: `${ctx.playerName} submitted payment for ${ctx.venue.name}.\nReference: ${ctx.reference}\n${items.text}\nTotal: ${ctx.total}`,
  };
}
