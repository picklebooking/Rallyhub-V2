export const MAIL_TRANSPORT = Symbol('MAIL_TRANSPORT');

export type MailTransportMessage = {
  from: string;
  replyTo?: string;
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type MailTransportResult = { status: 'sent' | 'failed' };

export interface MailTransport {
  send(message: MailTransportMessage): Promise<MailTransportResult>;
}
