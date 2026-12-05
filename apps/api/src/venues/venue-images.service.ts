import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { UploadUrlResponse } from '@workspace/shared';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AuthorizationService } from '../authorization/authorization.service';
import { StorageService } from '../storage/storage.service';
import {
  imageExtension,
  validateStorageKey,
  validateUpload,
  venueImageKey,
} from '../storage/storage.rules';
import type { ProofUploadUrlDto } from '../reservations/dto/reservation-payment.dto';
import { VenuesRepository } from './venues.repository';
import { venueImageEntry } from './venue-activity';

export type VenueImageKind = 'cover' | 'logo';

@Injectable()
export class VenueImagesService {
  private readonly logger = new Logger(VenueImagesService.name);

  constructor(
    private readonly venues: VenuesRepository,
    private readonly authorization: AuthorizationService,
    private readonly storage: StorageService,
    private readonly activity: ActivityLogService,
  ) {}

  async get(
    actorId: string,
    venueId: string,
  ): Promise<{ cover: string | null; logo: string | null }> {
    const venue = await this.managed(actorId, venueId);
    return {
      cover: await this.url(venue.coverImage),
      logo: await this.url(venue.logo),
    };
  }

  async uploadUrl(
    actorId: string,
    venueId: string,
    kind: VenueImageKind,
    dto: ProofUploadUrlDto,
  ): Promise<UploadUrlResponse> {
    await this.managed(actorId, venueId);
    const key = venueImageKey(venueId, kind, imageExtension(dto.contentType));
    return {
      ...(await this.storage.createUploadUrl(
        key,
        dto.contentType,
        dto.sizeBytes,
      )),
      key,
    };
  }

  async save(
    actorId: string,
    venueId: string,
    kind: VenueImageKind,
    key: string,
  ): Promise<{ cover: string | null; logo: string | null }> {
    const venue = await this.managed(actorId, venueId);
    validateStorageKey(key);
    if (!key.startsWith(`venues/${venueId}/${kind}/`))
      throw new BadRequestException('Image belongs to another venue or slot');
    const object = await this.storage.headObject(key);
    if (!object) throw new BadRequestException('Image upload is missing');
    validateUpload(object.contentType, object.sizeBytes);
    const oldKey = kind === 'cover' ? venue.coverImage : venue.logo;
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const updated = await this.venues.update(
      venueId,
      venue.tenantId,
      kind === 'cover' ? { coverImage: key } : { logo: key },
      actor,
      ({ before, after }) =>
        venueImageEntry('VENUE_IMAGE_UPDATED', kind, before, after),
    );
    if (oldKey?.startsWith(`venues/${venueId}/${kind}/`) && oldKey !== key) {
      try {
        await this.storage.deleteObject(oldKey);
      } catch {
        this.logger.warn('Old venue image cleanup failed');
      }
    }
    return {
      cover: await this.url(updated.coverImage),
      logo: await this.url(updated.logo),
    };
  }

  async remove(
    actorId: string,
    venueId: string,
    kind: VenueImageKind,
  ): Promise<{ cover: string | null; logo: string | null }> {
    const venue = await this.managed(actorId, venueId);
    const oldKey = kind === 'cover' ? venue.coverImage : venue.logo;
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const updated = await this.venues.update(
      venueId,
      venue.tenantId,
      kind === 'cover' ? { coverImage: null } : { logo: null },
      actor,
      ({ before, after }) =>
        venueImageEntry('VENUE_IMAGE_REMOVED', kind, before, after),
    );
    if (oldKey?.startsWith(`venues/${venueId}/${kind}/`)) {
      try {
        await this.storage.deleteObject(oldKey);
      } catch {
        this.logger.warn('Removed venue image cleanup failed');
      }
    }
    return {
      cover: await this.url(updated.coverImage),
      logo: await this.url(updated.logo),
    };
  }

  private async url(value: string | null): Promise<string | null> {
    if (!value?.startsWith('venues/')) return value;
    return this.storage.publicUrl(value);
  }

  private async managed(actorId: string, venueId: string) {
    const venue = await this.venues.findById(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      actorId,
      venue.tenantId,
      venue.id,
    );
    return venue;
  }
}
