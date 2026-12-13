import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { PrismaModule } from '../prisma/prisma.module';
import { VenueRequestsAdminController } from './venue-requests-admin.controller';
import { VenueRequestsController } from './venue-requests.controller';
import { VenueRequestsRepository } from './venue-requests.repository';
import { VenueRequestsService } from './venue-requests.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [VenueRequestsController, VenueRequestsAdminController],
  providers: [VenueRequestsRepository, VenueRequestsService],
})
export class VenueRequestsModule {}
