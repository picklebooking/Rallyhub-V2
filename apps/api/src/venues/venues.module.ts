import { VenueLifecycleController } from './venue-lifecycle.controller';
import { VenueLifecycleService } from './venue-lifecycle.service';
import { VenueLifecycleRepository } from './venue-lifecycle.repository';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { StorageModule } from '../storage/storage.module';
import { VenuePaymentSettingsService } from './venue-payment-settings.service';
import { VenuePaymentSettingsRepository } from './venue-payment-settings.repository';
import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { VenueBookingSettingsRepository } from './venue-booking-settings.repository';
import { VenueBookingSettingsService } from './venue-booking-settings.service';
import { VenuesController } from './venues.controller';
import { VenuesRepository } from './venues.repository';
import { VenuesService } from './venues.service';
import { VenueActivationService } from './venue-activation.service';
import { VenueActivationRepository } from './venue-activation.repository';
import { VenueImagesService } from './venue-images.service';

@Module({
  imports: [ActivityLogModule, AuthorizationModule, StorageModule],
  controllers: [VenuesController, VenueLifecycleController],
  providers: [
    VenueLifecycleService,
    VenueLifecycleRepository,
    VenuePaymentSettingsService,
    VenueImagesService,
    VenueActivationService,
    VenueActivationRepository,
    VenuePaymentSettingsRepository,
    VenuesRepository,
    VenuesService,
    VenueBookingSettingsRepository,
    VenueBookingSettingsService,
  ],
  exports: [VenuesRepository, VenuesService, VenueActivationService],
})
export class VenuesModule {}
