import { ActivityLogModule } from '../activity-log/activity-log.module';
import { ReservationExportSettings } from './reservation-export-settings';
import { ManualReservationService } from './manual-reservation.service';
import { StorageModule } from '../storage/storage.module';
import { AuthorizationModule } from '../authorization/authorization.module';
import { ReservationAccessService } from './reservation-access.service';
import { ReservationPaymentsService } from './reservation-payments.service';
import { ReservationTransitionsRepository } from './reservation-transitions.repository';
import {
  ReservationAdminController,
  ReservationExpiryController,
} from './reservation-admin.controller';
import { Module } from '@nestjs/common';
import { OpenPlayTokenHelper } from '../helper/open-play-token.helper';
import { PNRHelper } from '../helper/pnr.helper';
import { PNRRepository } from '../helper/pnr.repository';
import { ReservationsController } from './reservations.controller';
import { ReservationsRepository } from './reservations.repository';
import { ReservationsService } from './reservations.service';
import { VenueDashboardController } from './venue-dashboard.controller';
import { VenueDashboardService } from './venue-dashboard.service';
import { VenueScheduleController } from './venue-schedule.controller';
import { VenueScheduleService } from './venue-schedule.service';
import { MailModule } from '../mail/mail.module';
import { ReservationEmailNotifications } from './reservation-email-notifications';

@Module({
  imports: [ActivityLogModule, StorageModule, AuthorizationModule, MailModule],
  controllers: [
    ReservationsController,
    ReservationAdminController,
    ReservationExpiryController,
    VenueDashboardController,
    VenueScheduleController,
  ],
  providers: [
    ReservationExportSettings,
    ManualReservationService,
    ReservationAccessService,
    ReservationPaymentsService,
    ReservationEmailNotifications,
    ReservationTransitionsRepository,
    ReservationsService,
    VenueDashboardService,
    VenueScheduleService,
    ReservationsRepository,
    PNRHelper,
    PNRRepository,
    OpenPlayTokenHelper,
  ],
  exports: [ReservationsService],
})
export class ReservationsModule {}
