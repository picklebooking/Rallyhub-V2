import { Module } from '@nestjs/common';
import { ReservationsModule } from '../reservations/reservations.module';
import { CourtBookController } from './court-book.controller';
import { CourtBookService } from './court-book.service';

@Module({
  imports: [ReservationsModule],
  controllers: [CourtBookController],
  providers: [CourtBookService],
})
export class CourtBookModule {}
