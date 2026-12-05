import { ActivityLogService } from '../activity-log/activity-log.service';
import { changedFields } from '../activity-log/activity-log.redact';
import type { ActivityEntryInput } from '../activity-log/activity-log.types';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  UploadUrlResponse,
  VenuePaymentSettingsResponse,
} from '@workspace/shared';
import { AuthorizationService } from '../authorization/authorization.service';
import type { Venue } from '../generated/prisma/client';
import { StorageService } from '../storage/storage.service';
import {
  imageExtension,
  qrKey,
  validateStorageKey,
  validateUpload,
} from '../storage/storage.rules';
import type { ProofUploadUrlDto } from '../reservations/dto/reservation-payment.dto';
import type { PutVenuePaymentSettingsDto } from './dto/put-venue-payment-settings.dto';
import { VenuesRepository } from './venues.repository';
import { VenuePaymentSettingsRepository } from './venue-payment-settings.repository';
import { VenueActivationService } from './venue-activation.service';

@Injectable()
export class VenuePaymentSettingsService {
  private readonly logger = new Logger(VenuePaymentSettingsService.name);
  constructor(
    private readonly venues: VenuesRepository,
    private readonly payments: VenuePaymentSettingsRepository,
    private readonly authorization: AuthorizationService,
    private readonly storage: StorageService,
    private readonly venueActivation: VenueActivationService,
    private readonly activity: ActivityLogService,
  ) {}
  async get(
    actorId: string,
    venueId: string,
  ): Promise<VenuePaymentSettingsResponse> {
    return this.response(await this.managed(actorId, venueId));
  }
  async put(
    actorId: string,
    venueId: string,
    dto: PutVenuePaymentSettingsDto,
  ): Promise<VenuePaymentSettingsResponse> {
    const venue = await this.managed(actorId, venueId);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const updated = await this.payments.updateSettings(
      venue.id,
      venue.tenantId,
      dto,
      actor,
      ({ before, after }) => ({
        ...this.subject(after),
        action: 'PAYMENT_SETTINGS_UPDATED',
        summary: 'Payment settings updated',
        ...changedFields(
          this.paymentFields(before),
          this.paymentFields(after),
          ['hourlyRate', 'eveningRate', 'eveningStartsAtMinute', 'paymentMode'],
        ),
      }),
    );
    await this.venueActivation.activateIfReady(venue.id, actor);
    return this.response(updated);
  }
  async uploadUrl(
    actorId: string,
    venueId: string,
    dto: ProofUploadUrlDto,
  ): Promise<UploadUrlResponse> {
    const venue = await this.managed(actorId, venueId);
    const key = qrKey(venue.id, imageExtension(dto.contentType));
    return {
      ...(await this.storage.createUploadUrl(
        key,
        dto.contentType,
        dto.sizeBytes,
      )),
      key,
    };
  }
  async putQr(
    actorId: string,
    venueId: string,
    key: string,
  ): Promise<VenuePaymentSettingsResponse> {
    const venue = await this.managed(actorId, venueId);
    validateStorageKey(key);
    if (!key.startsWith(`qr/${venue.id}/`))
      throw new BadRequestException('QR belongs to another venue');
    const object = await this.storage.headObject(key);
    if (!object) throw new BadRequestException('QR upload is missing');
    validateUpload(object.contentType, object.sizeBytes);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const result = await this.payments.replaceQr(
      venue.id,
      venue.tenantId,
      key,
      actor,
      ({ before, after }) => ({
        ...this.subject(after),
        action: 'PAYMENT_QR_UPDATED',
        summary: 'Payment QR updated',
        before: { hasQr: before.paymentQrKey !== null },
        after: { hasQr: true, qrChanged: true },
      }),
    );
    await this.venueActivation.activateIfReady(venue.id, actor);
    if (result.oldKey && result.oldKey !== key) {
      try {
        await this.storage.deleteObject(result.oldKey);
      } catch {
        this.logger.warn(
          'Old QR cleanup failed after the replacement was saved',
        );
      }
    }
    return this.response(result.venue);
  }
  private subject(
    venue: Venue,
  ): Pick<
    ActivityEntryInput,
    'tenantId' | 'venueId' | 'entityType' | 'entityId' | 'metadata'
  > {
    return {
      tenantId: venue.tenantId,
      venueId: venue.id,
      entityType: 'Venue',
      entityId: venue.id,
      metadata: { venueName: venue.name, venueTimezone: venue.timezone },
    };
  }
  private paymentFields(venue: Venue) {
    return {
      hourlyRate: venue.hourlyRate?.toFixed(2) ?? null,
      eveningRate: venue.eveningRate?.toFixed(2) ?? null,
      eveningStartsAtMinute: venue.eveningStartsAtMinute,
      paymentMode: venue.paymentMode,
    };
  }
  private async managed(actorId: string, venueId: string): Promise<Venue> {
    const venue = await this.venues.findById(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      actorId,
      venue.tenantId,
      venue.id,
    );
    return venue;
  }
  private async response(venue: Venue): Promise<VenuePaymentSettingsResponse> {
    return {
      venueId: venue.id,
      hourlyRate: venue.hourlyRate?.toFixed(2) ?? null,
      eveningRate: venue.eveningRate?.toFixed(2) ?? null,
      eveningStartsAtMinute: venue.eveningStartsAtMinute,
      paymentMode: venue.paymentMode,
      hasQr: venue.paymentQrKey !== null,
      qrUrl: venue.paymentQrKey
        ? (await this.storage.createDownloadUrl(venue.paymentQrKey)).url
        : null,
    };
  }
}
