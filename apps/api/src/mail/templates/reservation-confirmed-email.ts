import { emailLayout, escapeHtml, formatItems, venueContact } from './layout';
import type { EmailTemplate, ReservationEmailContext } from './types';

export function reservationConfirmedEmail(
  ctx: ReservationEmailContext,
): EmailTemplate {
  const items = formatItems(ctx);
  const contact = venueContact(ctx);
  return {
    subject: `Reservation confirmed · ${ctx.reference}`,
    html: emailLayout(
      'Reservation confirmed',
      `<p>Hi ${escapeHtml(ctx.playerName)},</p><p><strong>${escapeHtml(ctx.venue.name)}</strong> confirmed your reservation.</p><p>Reference: <strong>${escapeHtml(ctx.reference)}</strong></p>${items.html}<p>Total: ${escapeHtml(ctx.total)}</p>${contact.html}`,
    ),
    text: `Hi ${ctx.playerName},\n\n${ctx.venue.name} confirmed your reservation.\nReference: ${ctx.reference}\n${items.text}\nTotal: ${ctx.total}${contact.text ? `\n${contact.text}` : ''}`,
  };
}
