import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { AuthorizationModule } from '../authorization/authorization.module';
import { EquipmentController } from './equipment.controller';
import { EquipmentRepository } from './equipment.repository';
import { EquipmentService } from './equipment.service';
import { PublicEquipmentController } from './public-equipment.controller';

@Module({
  imports: [ActivityLogModule, AuthorizationModule],
  controllers: [EquipmentController, PublicEquipmentController],
  providers: [EquipmentService, EquipmentRepository],
})
export class EquipmentModule {}
