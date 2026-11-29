import { Module } from '@nestjs/common';
import { MAIL_TRANSPORT } from './mail.transport';
import { MailService } from './mail.service';
import {
  createResendClient,
  RESEND_CLIENT_FACTORY,
  ResendMailTransport,
} from './resend-mail.transport';

@Module({
  providers: [
    MailService,
    ResendMailTransport,
    {
      provide: RESEND_CLIENT_FACTORY,
      useFactory: () => createResendClient,
    },
    { provide: MAIL_TRANSPORT, useExisting: ResendMailTransport },
  ],
  exports: [MailService],
})
export class MailModule {}
