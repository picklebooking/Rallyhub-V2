import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { MeController } from './me.controller';
import { MeService } from './me.service';

@Module({
  imports: [AuthorizationModule],
  controllers: [MeController],
  providers: [MeService],
})
export class MeModule {}
