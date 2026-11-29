import { Controller, Get, Param, Query } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { Throttle } from '@nestjs/throttler';
import type {
  ListPublicVenuesResponse,
  PublicVenueResponse,
  VenueAvailabilityResponse,
} from '@workspace/shared';
import { MainRoute } from '../constants/routes.constant';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { PublicService } from './public.service';

@Controller({
  path: MainRoute.MAIN_ROUTE.PUBLIC,
  version: MainRoute.API_VERSIONS.VERSION_ONE,
})
@AllowAnonymous()
@Throttle({ default: { limit: 120, ttl: 60_000, blockDuration: 60_000 } })
export class PublicController {
  constructor(private readonly service: PublicService) {}

  @Get('venues')
  list(): Promise<ListPublicVenuesResponse> {
    return this.service.list();
  }

  @Get('venues/:slug')
  detail(@Param('slug') slug: string): Promise<PublicVenueResponse> {
    return this.service.detail(slug);
  }

  @Get('venues/:slug/availability')
  availability(
    @Param('slug') slug: string,
    @Query() query: AvailabilityQueryDto,
  ): Promise<VenueAvailabilityResponse> {
    return this.service.availability(slug, query.date);
  }
}
