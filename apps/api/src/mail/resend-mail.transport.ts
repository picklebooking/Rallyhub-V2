import { Inject, Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';
import type {
  MailTransport,
  MailTransportMessage,
  MailTransportResult,
} from './mail.transport';

export const RESEND_CLIENT_FACTORY = Symbol('RESEND_CLIENT_FACTORY');

export type ResendClientFactory = (apiKey: string) => {
  emails: {
    send(message: MailTransportMessage): Promise<{
      data: { id: string } | null;
      error: { message: string } | null;
    }>;
  };
};

export function createResendClient(apiKey: string): Resend {
  return new Resend(apiKey);
}

@Injectable()
export class ResendMailTransport implements MailTransport {
  private readonly logger = new Logger(ResendMailTransport.name);

  constructor(
    @Inject(RESEND_CLIENT_FACTORY)
    private readonly clientFactory: ResendClientFactory,
  ) {}

  async send(message: MailTransportMessage): Promise<MailTransportResult> {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      this.logger.error('Resend API key is not configured.');
      return { status: 'failed' };
    }
    try {
      const response = await this.clientFactory(apiKey).emails.send(message);
      if (response.error) {
        this.logger.error('Resend rejected the email request.');
        return { status: 'failed' };
      }
      return { status: 'sent' };
    } catch {
      this.logger.error('Resend email request failed.');
      return { status: 'failed' };
    }
  }
}
