import { Controller, Get, Param, Query } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { Throttle } from '@nestjs/throttler';
import type { PublicEquipmentResponse } from '@workspace/shared';
import { MainRoute } from '../constants/routes.constant';
import { PublicEquipmentQueryDto } from './dto/public-equipment-query.dto';
import { EquipmentService } from './equipment.service';

@Controller({
  path: MainRoute.MAIN_ROUTE.PUBLIC,
  version: MainRoute.API_VERSIONS.VERSION_ONE,
})
@AllowAnonymous()
@Throttle({ default: { limit: 120, ttl: 60_000, blockDuration: 60_000 } })
export class PublicEquipmentController {
  constructor(private readonly service: EquipmentService) {}

  @Get('venues/:slug/equipment')
  catalog(
    @Param('slug') slug: string,
    @Query() query: PublicEquipmentQueryDto,
  ): Promise<PublicEquipmentResponse> {
    return this.service.publicCatalog(slug, query);
  }
}
