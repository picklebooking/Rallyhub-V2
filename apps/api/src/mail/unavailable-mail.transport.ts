import { Injectable, Logger } from '@nestjs/common';
import type {
  MailTransport,
  MailTransportMessage,
  MailTransportResult,
} from './mail.transport';

@Injectable()
export class UnavailableMailTransport implements MailTransport {
  private readonly logger = new Logger(UnavailableMailTransport.name);
  private hasLoggedUnavailable = false;

  send(message: MailTransportMessage): Promise<MailTransportResult> {
    void message;
    if (!this.hasLoggedUnavailable) {
      this.hasLoggedUnavailable = true;
      this.logger.error(
        'Mail transport is unavailable; install and configure the approved provider adapter.',
      );
    }
    return Promise.resolve({ status: 'failed' });
  }
}
