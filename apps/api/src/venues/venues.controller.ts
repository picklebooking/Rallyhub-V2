import {
  VenueQrUploadThrottlerGuard,
  VenueQrThrottlerGuard,
} from '../common/guards/reservation-throttler.guard';
import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type {
  GetAllVenuesResponse,
  VenueBySlugResponse,
  VenueResponse,
  VenueBookingSettingsResponse,
} from '@workspace/shared';
import { VenuePaymentSettingsService } from './venue-payment-settings.service';
import {
  PutVenuePaymentSettingsDto,
  PutVenueQrDto,
} from './dto/put-venue-payment-settings.dto';
import { ProofUploadUrlDto } from '../reservations/dto/reservation-payment.dto';
import type {
  UploadUrlResponse,
  VenuePaymentSettingsResponse,
} from '@workspace/shared';
import { CurrentTenant } from '../common/decorators/current-tenant.decorator';
import {
  CreateVenueDto,
  UpdateVenueDto,
  PutVenueBookingSettingsDto,
} from './dto';
import { VenueBookingSettingsService } from './venue-booking-settings.service';
import { VenuesService } from './venues.service';
import {
  VenueImagesService,
  type VenueImageKind,
} from './venue-images.service';
import { IsString } from 'class-validator';

class SaveVenueImageDto {
  @IsString()
  key!: string;
}

@Controller('venues')
export class VenuesController {
  /**
   * Constructs the `VenuesController`.
   *
   * @param {VenuesService} venuesService The service for handling venues.
   */
  constructor(
    private readonly venuesService: VenuesService,
    private readonly bookingSettings: VenueBookingSettingsService,
    private readonly paymentSettings: VenuePaymentSettingsService,
    private readonly images: VenueImagesService,
  ) {}

  private imageKind(value: string): VenueImageKind {
    if (value !== 'cover' && value !== 'logo')
      throw new BadRequestException('Invalid image kind');
    return value;
  }

  @Get(':id/images')
  getImages(@Session() session: UserSession, @Param('id') id: string) {
    return this.images.get(session.user.id, id);
  }

  @Post(':id/images/:kind/upload-url')
  @UseGuards(VenueQrUploadThrottlerGuard)
  getImageUploadUrl(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Param('kind') kind: string,
    @Body() dto: ProofUploadUrlDto,
  ) {
    return this.images.uploadUrl(
      session.user.id,
      id,
      this.imageKind(kind),
      dto,
    );
  }

  @Put(':id/images/:kind')
  @UseGuards(VenueQrThrottlerGuard)
  saveImage(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Param('kind') kind: string,
    @Body() dto: SaveVenueImageDto,
  ) {
    return this.images.save(session.user.id, id, this.imageKind(kind), dto.key);
  }

  @Delete(':id/images/:kind')
  removeImage(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Param('kind') kind: string,
  ) {
    return this.images.remove(session.user.id, id, this.imageKind(kind));
  }

  /**
   * Lists the venues the caller manages, newest first.
   *
   * @returns {Promise<GetAllVenuesResponse>} The caller's venues.
   */
  @Get()
  findAll(@Session() session: UserSession): Promise<GetAllVenuesResponse> {
    return this.venuesService.findAll(session.user.id);
  }

  /**
   * Finds a venue by its subdomain slug.
   *
   * @param   {string}                        slug The venue's slug.
   * @returns {Promise<VenueBySlugResponse>}        The matching venue.
   */
  @Get('by-slug/:slug')
  findBySlug(
    @Session() session: UserSession,
    @Param('slug') slug: string,
  ): Promise<VenueBySlugResponse> {
    return this.venuesService.findBySlug(session.user.id, slug);
  }

  /**
   * Finds a venue by its id.
   *
   * @param   {string}                 id The venue's id.
   * @returns {Promise<VenueResponse>}    The matching venue.
   */
  @Get(':id')
  findById(
    @Session() session: UserSession,
    @Param('id') id: string,
  ): Promise<VenueResponse> {
    return this.venuesService.findById(session.user.id, id);
  }

  @Get(':id/payment-settings')
  getPaymentSettings(
    @Session() session: UserSession,
    @Param('id') id: string,
  ): Promise<VenuePaymentSettingsResponse> {
    return this.paymentSettings.get(session.user.id, id);
  }
  @Put(':id/payment-settings')
  putPaymentSettings(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() dto: PutVenuePaymentSettingsDto,
  ): Promise<VenuePaymentSettingsResponse> {
    return this.paymentSettings.put(session.user.id, id, dto);
  }
  @Post(':id/payment-qr/upload-url')
  @UseGuards(VenueQrUploadThrottlerGuard)
  getQrUploadUrl(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() dto: ProofUploadUrlDto,
  ): Promise<UploadUrlResponse> {
    return this.paymentSettings.uploadUrl(session.user.id, id, dto);
  }
  @Put(':id/payment-qr')
  @UseGuards(VenueQrThrottlerGuard)
  putPaymentQr(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() dto: PutVenueQrDto,
  ): Promise<VenuePaymentSettingsResponse> {
    return this.paymentSettings.putQr(session.user.id, id, dto.key);
  }

  @Get(':id/booking-settings')
  getBookingSettings(
    @Session() session: UserSession,
    @Param('id') id: string,
  ): Promise<VenueBookingSettingsResponse> {
    return this.bookingSettings.get(session.user.id, id);
  }

  @Put(':id/booking-settings')
  putBookingSettings(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() dto: PutVenueBookingSettingsDto,
  ): Promise<VenueBookingSettingsResponse> {
    return this.bookingSettings.put(session.user.id, id, dto);
  }

  @Delete(':id/booking-settings')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteBookingSettings(
    @Session() session: UserSession,
    @Param('id') id: string,
  ): Promise<void> {
    return this.bookingSettings.remove(session.user.id, id);
  }

  /**
   * Creates a new venue for the current tenant.
   *
   * @param   {string}                tenantId The current tenant's id,
   *          resolved from the request (X-Tenant-Id) — never trusted from
   *          the request body. There is no venue in scope yet at creation
   *          time, so `@CurrentVenue()` cannot be used here.
   * @param   {CreateVenueDto}        dto      The venue payload.
   * @returns {Promise<VenueResponse>}          The created venue.
   */
  @Post()
  create(
    @Session() session: UserSession,
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateVenueDto,
  ): Promise<VenueResponse> {
    return this.venuesService.create(session.user.id, tenantId, dto);
  }

  /**
   * Updates an existing venue.
   *
   * @param   {string}                 id  The venue's id.
   * @param   {UpdateVenueDto}         dto The fields to update.
   * @returns {Promise<VenueResponse>}      The updated venue.
   */
  @Patch(':id')
  update(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() dto: UpdateVenueDto,
  ): Promise<VenueResponse> {
    return this.venuesService.update(session.user.id, id, dto);
  }

  /**
   * Deletes a venue. Fails with a 409 if the venue's courts still have
   * bookings.
   *
   * @param   {string}        id The venue's id.
   * @returns {Promise<void>}
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @Session() session: UserSession,
    @Param('id') id: string,
  ): Promise<void> {
    return this.venuesService.delete(session.user.id, id);
  }
}
