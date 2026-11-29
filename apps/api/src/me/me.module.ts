import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { ReservationsModule } from '../reservations/reservations.module';
import { MeController } from './me.controller';
import { MeService } from './me.service';

@Module({
  imports: [AuthorizationModule, ReservationsModule],
  controllers: [MeController],
  providers: [MeService],
})
export class MeModule {}
