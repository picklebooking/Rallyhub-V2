import type { ReservationEmailContext } from './types';

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

export function emailLayout(heading: string, content: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(heading)}</title></head><body><main><h1>${escapeHtml(heading)}</h1>${content}<p>Thank you,<br>RallyHub</p></main></body></html>`;
}

export function formatVenueDateTime(
  value: Date | string,
  timezone: string,
): string {
  const date = value instanceof Date ? value : new Date(value);
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
  return `${formatted} (${timezone})`;
}

export function formatItems(ctx: ReservationEmailContext): {
  html: string;
  text: string;
} {
  const rows = ctx.items.map((item) => {
    const court = escapeHtml(item.court);
    const start = formatVenueDateTime(item.start, ctx.timezone);
    const end = formatVenueDateTime(item.end, ctx.timezone);
    return {
      html: `<li><strong>${court}</strong>: ${escapeHtml(start)} – ${escapeHtml(end)}</li>`,
      text: `${item.court}: ${start} – ${end}`,
    };
  });
  return {
    html: `<ul>${rows.map((row) => row.html).join('')}</ul>`,
    text: rows.map((row) => `• ${row.text}`).join('\n'),
  };
}

export function venueContact(ctx: ReservationEmailContext): {
  html: string;
  text: string;
} {
  const values = [ctx.venue.email, ctx.venue.phone].filter(
    (value): value is string => Boolean(value),
  );
  return {
    html: values.length
      ? `<p>Contact the venue: ${values.map((value) => escapeHtml(value)).join(' · ')}</p>`
      : '',
    text: values.length ? `Contact the venue: ${values.join(' · ')}` : '',
  };
}
