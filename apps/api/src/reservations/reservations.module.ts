import { Module } from '@nestjs/common';
import { OpenPlayTokenHelper } from '../helper/open-play-token.helper';
import { PNRHelper } from '../helper/pnr.helper';
import { PNRRepository } from '../helper/pnr.repository';
import { ReservationsController } from './reservations.controller';
import { ReservationsRepository } from './reservations.repository';
import { ReservationsService } from './reservations.service';

@Module({
  controllers: [ReservationsController],
  providers: [
    ReservationsService,
    ReservationsRepository,
    PNRHelper,
    PNRRepository,
    OpenPlayTokenHelper,
  ],
  exports: [ReservationsService],
})
export class ReservationsModule {}
