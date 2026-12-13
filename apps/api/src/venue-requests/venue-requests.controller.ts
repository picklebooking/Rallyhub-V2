import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { Throttle } from '@nestjs/throttler';
import { CreateVenueRequestDto } from './dto/create-venue-request.dto';
import { VenueRequestsService } from './venue-requests.service';

@Controller({ path: 'venue-requests', version: '1' })
export class VenueRequestsController {
  constructor(private readonly service: VenueRequestsService) {}

  @Post()
  @AllowAnonymous()
  @Throttle({ default: { limit: 10, ttl: 60_000, blockDuration: 60_000 } })
  @HttpCode(204)
  create(@Body() dto: CreateVenueRequestDto): Promise<void> {
    return this.service.create(dto);
  }
}
