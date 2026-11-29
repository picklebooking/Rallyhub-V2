import { emailLayout, escapeHtml, formatItems, venueContact } from './layout';
import type { EmailTemplate, ReservationEmailContext } from './types';

export function reservationRejectedEmail(
  ctx: ReservationEmailContext,
): EmailTemplate {
  const items = formatItems(ctx);
  const contact = venueContact(ctx);
  const reason = ctx.reason?.trim() || null;
  const reasonHtml = reason ? `<p>Reason: ${escapeHtml(reason)}</p>` : '';
  const reasonText = reason ? `\nReason: ${reason}` : '';
  return {
    subject: `Reservation cancelled · ${ctx.reference}`,
    html: emailLayout(
      'Reservation cancelled',
      `<p>Hi ${escapeHtml(ctx.playerName)},</p><p><strong>${escapeHtml(ctx.venue.name)}</strong> cancelled your reservation.</p><p>Reference: <strong>${escapeHtml(ctx.reference)}</strong></p>${items.html}${reasonHtml}${contact.html}`,
    ),
    text: `Hi ${ctx.playerName},\n\n${ctx.venue.name} cancelled your reservation.\nReference: ${ctx.reference}\n${items.text}${reasonText}${contact.text ? `\n${contact.text}` : ''}`,
  };
}
