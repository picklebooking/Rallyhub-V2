import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { buildSender, getMailMode, type MailVenue } from './mail.config';
import {
  MAIL_TRANSPORT,
  type MailTransport,
  type MailTransportMessage,
} from './mail.transport';

export const MAIL_SEND_TIMEOUT_MS = 5_000;

export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  venue?: MailVenue;
  /** Console mode must never log credential-reset links or tokens. */
  sensitive?: boolean;
};

export type MailSendResult = {
  status: 'sent' | 'logged' | 'skipped' | 'failed';
};

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @Inject(MAIL_TRANSPORT) private readonly transport: MailTransport,
  ) {}

  onModuleInit(): void {
    if (
      process.env.EMAIL_VERIFICATION_REQUIRED === 'true' &&
      getMailMode(process.env) !== 'live'
    ) {
      this.logger.warn(
        'EMAIL_VERIFICATION_REQUIRED is enabled outside live mail mode; verification delivery cannot reach arbitrary users.',
      );
    }
  }

  async send(message: MailMessage): Promise<MailSendResult> {
    const mode = getMailMode(process.env);
    if (mode === 'console') {
      if (message.sensitive) {
        this.logger.log('Sensitive email suppressed in console mode.');
        return { status: 'logged' };
      }
      // Verification links are logged only in local console mode so developers
      // can complete the flow. Never log tokens in sandbox/live modes.
      this.logger.log(
        `Email (development only): ${JSON.stringify({
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
        })}`,
      );
      return { status: 'logged' };
    }

    const sandboxTo = process.env.MAIL_SANDBOX_TO?.trim();
    if (mode === 'sandbox' && !sandboxTo) {
      this.logger.warn(
        'Skipping sandbox email because MAIL_SANDBOX_TO is not configured.',
      );
      return { status: 'skipped' };
    }

    const sender = buildSender(mode, message.venue);
    const outgoing: MailTransportMessage = {
      ...sender,
      to: mode === 'sandbox' ? sandboxTo! : message.to,
      subject:
        mode === 'sandbox'
          ? `[for ${message.to}] ${message.subject}`
          : message.subject,
      html: message.html,
      text: message.text,
    };

    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(
          () => reject(new Error('Mail send timed out')),
          MAIL_SEND_TIMEOUT_MS,
        );
      });
      const result = await Promise.race([
        this.transport.send(outgoing),
        timeoutPromise,
      ]);
      return { status: result.status };
    } catch {
      this.logger.error('Mail delivery failed.');
      return { status: 'failed' };
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }
}
