import { Module } from '@nestjs/common';
import { MAIL_TRANSPORT } from './mail.transport';
import { MailService } from './mail.service';
import { UnavailableMailTransport } from './unavailable-mail.transport';

@Module({
  providers: [
    MailService,
    UnavailableMailTransport,
    { provide: MAIL_TRANSPORT, useExisting: UnavailableMailTransport },
  ],
  exports: [MailService],
})
export class MailModule {}
