export type ReservationEmailContext = {
  playerName: string;
  venue: { name: string; email: string | null; phone: string | null };
  reference: string;
  items: { court: string; start: Date | string; end: Date | string }[];
  total: string;
  holdDeadline: Date | string | null;
  reason?: string | null;
  timezone: string;
};

export type EmailTemplate = { subject: string; html: string; text: string };
