import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { ReservationResponse } from '@workspace/shared';
import { AuthorizationService } from '../authorization/authorization.service';
import { StorageService } from '../storage/storage.service';
import {
  ReservationsRepository,
  type ReservationRecord,
} from './reservations.repository';
import { toReservationResponse } from './reservation.mapper';

@Injectable()
export class ReservationAccessService {
  constructor(
    private readonly repository: ReservationsRepository,
    private readonly authorization: AuthorizationService,
    private readonly storage: StorageService,
  ) {}
  assertManager(
    actorId: string,
    tenantId: string,
    venueId: string,
  ): Promise<void> {
    return this.authorization.assertCanManageVenue(actorId, tenantId, venueId);
  }
  async accessible(
    reference: string,
    actorId: string,
  ): Promise<ReservationRecord> {
    const record = await this.repository.findByReference(reference);
    if (!record) throw new NotFoundException('Reservation not found');
    if (record.userId === actorId) return record;
    try {
      await this.authorization.assertCanManageVenue(
        actorId,
        record.venue.tenantId,
        record.venueId,
      );
    } catch (error: unknown) {
      if (error instanceof ForbiddenException)
        throw new NotFoundException('Reservation not found');
      throw error;
    }
    return record;
  }
  async owned(reference: string, actorId: string): Promise<ReservationRecord> {
    const record = await this.repository.findByReference(reference);
    if (!record || record.userId !== actorId)
      throw new NotFoundException('Reservation not found');
    return record;
  }
  async view(record: ReservationRecord): Promise<ReservationResponse> {
    const response = toReservationResponse(record);
    if (
      record.venue.paymentQrKey &&
      ['AWAITING_PAYMENT', 'PAYMENT_SUBMITTED'].includes(record.status)
    )
      response.qrUrl = (
        await this.storage.createDownloadUrl(record.venue.paymentQrKey)
      ).url;
    return response;
  }
}
