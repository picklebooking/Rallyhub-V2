import {
  emailLayout,
  escapeHtml,
  formatItems,
  formatVenueDateTime,
} from './layout';
import type { EmailTemplate, ReservationEmailContext } from './types';

export function reservationReceivedEmail(
  ctx: ReservationEmailContext,
): EmailTemplate {
  const items = formatItems(ctx);
  const venue = escapeHtml(ctx.venue.name);
  const player = escapeHtml(ctx.playerName);
  const reference = escapeHtml(ctx.reference);
  const hold = ctx.holdDeadline
    ? formatVenueDateTime(ctx.holdDeadline, ctx.timezone)
    : null;
  const holdHtml = hold
    ? `<p>Please complete payment before ${escapeHtml(hold)}.</p>`
    : '';
  const holdText = hold ? `\nPlease complete payment before ${hold}.` : '';
  return {
    subject: `Reservation received · ${ctx.reference}`,
    html: emailLayout(
      'Reservation received',
      `<p>Hi ${player},</p><p>Your reservation request at <strong>${venue}</strong> has been received.</p><p>Reference: <strong>${reference}</strong></p>${items.html}<p>Total: ${escapeHtml(ctx.total)}</p>${holdHtml}`,
    ),
    text: `Hi ${ctx.playerName},\n\nYour reservation request at ${ctx.venue.name} has been received.\nReference: ${ctx.reference}\n${items.text}\nTotal: ${ctx.total}${holdText}`,
  };
}
