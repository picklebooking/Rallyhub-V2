import { reservationDisplay } from './reservation-display';
import { ActivityLogService } from '../activity-log/activity-log.service';
import {
  paymentDecisionActivity,
  reservationActivitySubject,
} from './reservation-audit.builders';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  DownloadUrlResponse,
  ExportVenueReservationsQuery,
  ListVenueReservationsQuery,
  ListVenueReservationsResponse,
  ReservationErrorBody,
  ReservationResponse,
  UploadUrlResponse,
} from '@workspace/shared';
import {
  shiftDate,
  toInstant,
  type LocalDate,
} from '../court-book/booking-rules';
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
import { ReservationExportSettings } from './reservation-export-settings';
import { buildReservationsCsv, csvLocalDate } from './reservation-csv';
import { ReservationEmailNotifications } from './reservation-email-notifications';

@Injectable()
export class ReservationPaymentsService {
  private readonly logger = new Logger(ReservationPaymentsService.name);
  constructor(
    private readonly repository: ReservationsRepository,
    private readonly transitions: ReservationTransitionsRepository,
    private readonly access: ReservationAccessService,
    private readonly storage: StorageService,
    private readonly emails: ReservationEmailNotifications,
    private readonly exportSettings: ReservationExportSettings,
    private readonly activity: ActivityLogService,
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
    const updated = requireUpdatedReservation(
      await this.transitions.mutate(record.id, { kind: 'mark-paid' }),
      record,
    );
    await this.emails.paymentSubmitted(updated);
    return this.access.view(updated);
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
    const actor = await this.activity.resolveActor(
      actorId,
      record.venue.tenantId,
    );
    const mutation: Extract<
      ReservationMutation,
      { kind: 'confirm' | 'reject' }
    > =
      action === 'confirm'
        ? { kind: 'confirm', actorId }
        : { kind: 'reject', actorId, reason };
    const updated = requireUpdatedReservation(
      await this.transitions.mutate(record.id, mutation, record.status, {
        actor,
        build: ({ before, after }) =>
          paymentDecisionActivity(before, after, action),
      }),
      record,
    );
    if (action === 'confirm') await this.emails.confirmed(updated);
    else await this.emails.rejected(updated);
    return this.access.view(updated);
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
    const result = await this.storage.createDownloadUrl(record.proofReceiptKey);
    if (record.userId !== actorId) {
      const actor = await this.activity.resolveActor(
        actorId,
        record.venue.tenantId,
      );
      const subject = reservationActivitySubject(record);
      await this.repository.recordRead(actor, {
        ...subject,
        action: 'RECEIPT_VIEWED',
        summary: 'Receipt link issued',
        metadata: { ...subject.metadata, reference: record.reference },
      });
    }
    return result;
  }

  async list(
    venueId: string,
    actorId: string,
    query: ListVenueReservationsQuery,
  ): Promise<ListVenueReservationsResponse> {
    const { rows } = await this.findListRows(venueId, actorId, query);
    const earliestItemStart = (row: (typeof rows)[number]): number =>
      row.bookings.length
        ? Math.min(...row.bookings.map((booking) => booking.bookDate.getTime()))
        : Number.NEGATIVE_INFINITY;
    rows.sort(
      (left, right) =>
        earliestItemStart(right) - earliestItemStart(left) ||
        (left.id < right.id ? -1 : left.id > right.id ? 1 : 0),
    );
    const page = query.page ?? 1;
    const isLegacyRequest =
      query.from === undefined &&
      query.to === undefined &&
      query.q === undefined &&
      query.page === undefined &&
      query.pageSize === undefined;
    const pageSize = query.pageSize ?? (isLegacyRequest ? 100 : 25);
    const total = rows.length;
    const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
    return {
      reservations: await Promise.all(
        pageRows.map(async (row) => ({
          ...(await this.access.view(row)),
          player: row.user ?? {
            id: '',
            email:
              row.source === 'MANUAL' ? '' : (row.bookings[0]?.userEmail ?? ''),
            name: reservationDisplay(row).name,
          },
          source: row.source,
          guestPhone: row.guestPhone,
          isVenueHosted: reservationDisplay(row).isVenueHosted,
          isPaid: reservationDisplay(row).isPaid,
          needsProof: !row.proofReferenceNumber && !row.proofReceiptKey,
        })),
      ),
      total,
      page,
      pageSize,
    };
  }

  private async findListRows(
    venueId: string,
    actorId: string,
    query: ExportVenueReservationsQuery,
    forExport = false,
  ) {
    const venue = await this.repository.findVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.access.assertManager(actorId, venue.tenantId, venue.id);
    if (query.completed && query.status && query.status !== 'CONFIRMED')
      throw new BadRequestException('completed requires CONFIRMED status');
    if (query.from && query.to && query.from > query.to)
      throw new BadRequestException('from must be on or before to');
    const parseDate = (value: string): LocalDate => {
      const [year, month, day] = value.split('-').map(Number);
      return { year, month, day };
    };
    const from = query.from
      ? toInstant(parseDate(query.from), 0, venue.timezone)
      : undefined;
    const toExclusive = query.to
      ? toInstant(shiftDate(parseDate(query.to), 1), 0, venue.timezone)
      : undefined;
    const filters = {
      status: query.status,
      from,
      toExclusive,
      query: query.q,
      courtId: query.courtId,
      completed: query.completed,
      now: new Date(),
    };
    const rows = forExport
      ? await this.repository.listExport(
          venueId,
          filters,
          this.exportSettings.limit + 1,
        )
      : await this.repository.list(venueId, filters);
    return { venue, rows };
  }

  async exportCsv(
    venueId: string,
    actorId: string,
    query: ExportVenueReservationsQuery,
  ): Promise<{ csv: string; filename: string; truncated: boolean }> {
    const { venue, rows } = await this.findListRows(
      venueId,
      actorId,
      query,
      true,
    );
    const truncated = rows.length > this.exportSettings.limit;
    const csv = buildReservationsCsv(
      rows.slice(0, this.exportSettings.limit).map((row) => ({
        reference: row.reference,
        status: row.status,
        source: row.source,
        name: reservationDisplay(row).name,
        paymentExempt: reservationDisplay(row).isVenueHosted,
        phone: row.guestPhone ?? '',
        courts: [...new Set(row.bookings.map((booking) => booking.court.name))],
        start: new Date(
          Math.min(...row.bookings.map((booking) => +booking.bookDate)),
        ).toISOString(),
        end: new Date(
          Math.max(
            ...row.schedules.map((schedule) => +schedule.dateTimeVacant),
          ),
        ).toISOString(),
        total: row.total.toFixed(2),
        isPaid:
          row.bookings.length > 0 &&
          row.bookings.every((booking) => booking.isPaid),
      })),
      venue.timezone,
    );
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    await this.repository.recordRead(actor, {
      tenantId: venue.tenantId,
      venueId: venue.id,
      action: 'RESERVATIONS_EXPORTED',
      entityType: 'Reservation',
      summary: 'Reservations exported',
      metadata: {
        filters: {
          status: query.status,
          from: query.from,
          to: query.to,
          courtId: query.courtId,
          completed: query.completed,
          hasSearch: Boolean(query.q),
        },
        rowCount: Math.min(rows.length, this.exportSettings.limit),
        truncated,
        venueTimezone: venue.timezone,
        venueName: venue.name,
      },
    });
    return {
      csv,
      filename: `bookings-${venue.slug}-${csvLocalDate(new Date(), venue.timezone)}.csv`,
      truncated,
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
