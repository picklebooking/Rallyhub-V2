import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  DownloadUrlResponse,
  ListVenueReservationsResponse,
  ReservationErrorBody,
  ReservationResponse,
  ReservationStatus,
  UploadUrlResponse,
} from '@workspace/shared';
import { ErrorConstant } from '../constants/error-code.constant';
import { StorageService } from '../storage/storage.service';
import {
  imageExtension,
  receiptKey,
  validateStorageKey,
  validateUpload,
} from '../storage/storage.rules';
import {
  AttachProofDto,
  ProofUploadUrlDto,
} from './dto/reservation-payment.dto';
import {
  ReservationsRepository,
  type ReservationRecord,
} from './reservations.repository';
import {
  ReservationTransitionsRepository,
  type ReservationMutation,
} from './reservation-transitions.repository';
import { ReservationAccessService } from './reservation-access.service';
import { requireUpdatedReservation } from './reservation-transition-errors';

@Injectable()
export class ReservationPaymentsService {
  private readonly logger = new Logger(ReservationPaymentsService.name);
  constructor(
    private readonly repository: ReservationsRepository,
    private readonly transitions: ReservationTransitionsRepository,
    private readonly access: ReservationAccessService,
    private readonly storage: StorageService,
  ) {}

  expire(): Promise<number> {
    return this.transitions.expire(new Date());
  }

  async get(reference: string, actorId: string): Promise<ReservationResponse> {
    return this.access.view(await this.access.accessible(reference, actorId));
  }

  async markPaid(
    reference: string,
    actorId: string,
  ): Promise<ReservationResponse> {
    const record = await this.access.owned(reference, actorId);
    return this.access.view(
      requireUpdatedReservation(
        await this.transitions.mutate(record.id, { kind: 'mark-paid' }),
        record,
      ),
    );
  }

  async resolve(
    reference: string,
    actorId: string,
    action: 'confirm' | 'reject',
    reason?: string,
  ): Promise<ReservationResponse> {
    const record = await this.access.accessible(reference, actorId);
    await this.access.assertManager(
      actorId,
      record.venue.tenantId,
      record.venueId,
    );
    const mutation: ReservationMutation =
      action === 'confirm'
        ? { kind: 'confirm', actorId }
        : { kind: 'reject', actorId, reason };
    return this.access.view(
      requireUpdatedReservation(
        await this.transitions.mutate(record.id, mutation, record.status),
        record,
      ),
    );
  }

  async attachProof(
    reference: string,
    actorId: string,
    dto: AttachProofDto,
  ): Promise<ReservationResponse> {
    const record = await this.access.owned(reference, actorId);
    this.assertProofState(record);
    const referenceNumber = dto.referenceNumber?.trim();
    if (!referenceNumber && !dto.receiptKey)
      throw new BadRequestException({
        statusCode: 400,
        code: 'PROOF_INVALID',
        message: ErrorConstant.RESERVATION_MESSAGES.PROOF_INVALID,
      } satisfies ReservationErrorBody);
    if (dto.receiptKey) {
      validateStorageKey(dto.receiptKey);
      if (
        !dto.receiptKey.startsWith(`receipts/${record.venueId}/${record.id}/`)
      )
        throw new BadRequestException('Receipt belongs to another reservation');
      const object = await this.storage.headObject(dto.receiptKey);
      if (!object) throw new BadRequestException('Receipt upload is missing');
      validateUpload(object.contentType, object.sizeBytes);
    }
    const outcome = await this.transitions.mutate(record.id, {
      kind: 'proof',
      referenceNumber,
      receiptKey: dto.receiptKey,
    });
    const updated = requireUpdatedReservation(outcome, record);
    if (
      outcome.kind === 'UPDATED' &&
      dto.receiptKey &&
      outcome.oldReceiptKey &&
      outcome.oldReceiptKey !== dto.receiptKey
    ) {
      try {
        await this.storage.deleteObject(outcome.oldReceiptKey);
      } catch {
        this.logger.warn('Old receipt cleanup failed after proof was saved');
      }
    }
    return this.access.view(updated);
  }

  async uploadUrl(
    reference: string,
    actorId: string,
    dto: ProofUploadUrlDto,
  ): Promise<UploadUrlResponse> {
    const record = await this.access.owned(reference, actorId);
    this.assertProofState(record);
    const key = receiptKey(
      record.venueId,
      record.id,
      imageExtension(dto.contentType),
    );
    return {
      ...(await this.storage.createUploadUrl(
        key,
        dto.contentType,
        dto.sizeBytes,
      )),
      key,
    };
  }

  async receiptUrl(
    reference: string,
    actorId: string,
  ): Promise<DownloadUrlResponse> {
    const record = await this.access.accessible(reference, actorId);
    if (!record.proofReceiptKey)
      throw new NotFoundException('Receipt not found');
    return this.storage.createDownloadUrl(record.proofReceiptKey);
  }

  async list(
    venueId: string,
    actorId: string,
    status?: ReservationStatus,
  ): Promise<ListVenueReservationsResponse> {
    const venue = await this.repository.findVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.access.assertManager(actorId, venue.tenantId, venue.id);
    const rows = await this.repository.list(venueId, status);
    return {
      reservations: await Promise.all(
        rows.map(async (row) => ({
          ...(await this.access.view(row)),
          player: row.user ?? {
            id: '',
            email: row.bookings[0]?.userEmail ?? '',
            name: null,
          },
          needsProof: !row.proofReferenceNumber && !row.proofReceiptKey,
        })),
      ),
    };
  }

  private assertProofState(record: ReservationRecord): void {
    if (!['AWAITING_PAYMENT', 'PAYMENT_SUBMITTED'].includes(record.status))
      throw new ConflictException({
        statusCode: 409,
        code: 'INVALID_TRANSITION',
        message: ErrorConstant.RESERVATION_MESSAGES.INVALID_TRANSITION,
      } satisfies ReservationErrorBody);
  }
}
