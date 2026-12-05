import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SaveVenueClosureRequest, VenueClosure } from '@workspace/shared';
import type {
  Prisma,
  VenueClosure as VenueClosureRow,
} from '../generated/prisma/client';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AuthorizationService } from '../authorization/authorization.service';
import {
  shiftDate,
  toInstant,
  type LocalDate,
} from '../court-book/booking-rules';
import { closureActivity } from './closure-activity';
import { VenueClosuresRepository } from './venue-closures.repository';

function parseLocalDate(value: string): LocalDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new BadRequestException('Invalid local date');
  const date = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
  const check = new Date(Date.UTC(date.year, date.month - 1, date.day));
  if (
    check.getUTCFullYear() !== date.year ||
    check.getUTCMonth() + 1 !== date.month ||
    check.getUTCDate() !== date.day
  )
    throw new BadRequestException('Invalid local date');
  return date;
}

function minute(value: string): number {
  const [hour, minutes] = value.split(':').map(Number);
  return hour * 60 + minutes;
}

function view(row: VenueClosureRow): VenueClosure {
  return {
    id: row.id,
    venueId: row.venueId,
    scope: row.scope,
    courtIds: row.courtIds,
    reason: row.reason,
    note: row.note,
    localDate: row.localDate,
    allDay: row.allDay,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    createdById: row.createdById,
    updatedById: row.updatedById,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class VenueClosuresService {
  constructor(
    private readonly repository: VenueClosuresRepository,
    private readonly authorization: AuthorizationService,
    private readonly activity: ActivityLogService,
  ) {}

  private async venue(venueId: string, actorId: string) {
    const venue = await this.repository.findVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      actorId,
      venue.tenantId,
      venue.id,
    );
    return venue;
  }

  async list(
    venueId: string,
    actorId: string,
    from: string,
    to: string,
  ): Promise<VenueClosure[]> {
    const venue = await this.venue(venueId, actorId);
    const fromDate = parseLocalDate(from);
    const toDate = parseLocalDate(to);
    const dayNumber = (date: LocalDate) =>
      Date.UTC(date.year, date.month - 1, date.day) / 86_400_000;
    const days = dayNumber(toDate) - dayNumber(fromDate) + 1;
    if (days < 1 || days > 30)
      throw new BadRequestException('Choose a date range of at most 30 days');
    const start = toInstant(fromDate, 0, venue.timezone);
    const end = toInstant(shiftDate(toDate, 1), 0, venue.timezone);
    const rows = await this.repository.list(venueId, start, end);
    return rows.map(view);
  }

  async create(
    venueId: string,
    actorId: string,
    input: SaveVenueClosureRequest,
  ): Promise<VenueClosure> {
    const venue = await this.venue(venueId, actorId);
    const data = this.prepare(
      input,
      venue.timezone,
      venue.courts.map((court) => court.id),
    );
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const row = await this.repository.transaction(async (tx) => {
      await this.repository.lockCourts(tx, {
        courtIds: data.affectedCourtIds,
        venueId,
        now: new Date(),
      });
      await this.assertNoBookings(
        tx,
        venueId,
        data.affectedCourtIds,
        data.startsAt,
        data.endsAt,
      );
      const created = await this.repository.create(tx, {
        ...data.record,
        venueId,
        createdById: actorId,
        updatedById: actorId,
      });
      await this.activity.record(
        tx,
        actor,
        closureActivity('CLOSURE_CREATED', venue, null, created),
      );
      return created;
    });
    return view(row);
  }

  async update(
    venueId: string,
    closureId: string,
    actorId: string,
    input: SaveVenueClosureRequest,
  ): Promise<VenueClosure> {
    const venue = await this.venue(venueId, actorId);
    const data = this.prepare(
      input,
      venue.timezone,
      venue.courts.map((court) => court.id),
    );
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const row = await this.repository.transaction(async (tx) => {
      await this.repository.lockCourts(tx, {
        courtIds: venue.courts.map((court) => court.id),
        venueId,
        now: new Date(),
      });
      const original = await this.repository.findClosure(
        tx,
        venueId,
        closureId,
      );
      if (!original) throw new NotFoundException('Closure not found');
      if (original.endsAt <= new Date())
        throw new ConflictException('Past closures cannot be edited');
      await this.assertNoBookings(
        tx,
        venueId,
        data.affectedCourtIds,
        data.startsAt,
        data.endsAt,
      );
      const updated = await this.repository.update(tx, closureId, {
        ...data.record,
        updatedById: actorId,
      });
      const entry = closureActivity(
        'CLOSURE_UPDATED',
        venue,
        original,
        updated,
      );
      if (entry.before || entry.after)
        await this.activity.record(tx, actor, entry);
      return updated;
    });
    return view(row);
  }

  async remove(
    venueId: string,
    closureId: string,
    actorId: string,
  ): Promise<VenueClosure> {
    const venue = await this.venue(venueId, actorId);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const row = await this.repository.transaction(async (tx) => {
      await this.repository.lockCourts(tx, {
        courtIds: venue.courts.map((court) => court.id),
        venueId,
        now: new Date(),
      });
      const original = await this.repository.findClosure(
        tx,
        venueId,
        closureId,
      );
      if (!original) throw new NotFoundException('Closure not found');
      if (original.endsAt <= new Date())
        throw new ConflictException('Past closures cannot be removed');
      const removed = await this.repository.update(tx, closureId, {
        removedAt: new Date(),
        updatedById: actorId,
      });
      await this.activity.record(
        tx,
        actor,
        closureActivity('CLOSURE_DELETED', venue, original, null),
      );
      return removed;
    });
    return view(row);
  }

  private prepare(
    input: SaveVenueClosureRequest,
    timezone: string,
    venueCourtIds: string[],
  ) {
    const date = parseLocalDate(input.localDate);
    if (input.scope === 'VENUE' && input.courtIds.length)
      throw new BadRequestException(
        'Whole-venue closures must not select courts',
      );
    if (
      input.scope === 'COURTS' &&
      (!input.courtIds.length ||
        input.courtIds.some((id) => !venueCourtIds.includes(id)))
    )
      throw new BadRequestException('Select courts from this venue');
    if (input.allDay && (input.startTime || input.endTime))
      throw new BadRequestException(
        'Full-day closures do not use start or end times',
      );
    if (
      !input.allDay &&
      (!input.startTime ||
        !input.endTime ||
        minute(input.startTime) >= minute(input.endTime))
    )
      throw new BadRequestException('Choose an end time after the start time');
    const startsAt = toInstant(
      date,
      input.allDay ? 0 : minute(input.startTime!),
      timezone,
    );
    const endsAt = toInstant(
      date,
      input.allDay ? 1440 : minute(input.endTime!),
      timezone,
    );
    if (endsAt <= startsAt || endsAt <= new Date())
      throw new BadRequestException('Closure must end in the future');
    return {
      startsAt,
      endsAt,
      affectedCourtIds:
        input.scope === 'VENUE' ? venueCourtIds : input.courtIds,
      record: {
        scope: input.scope,
        courtIds: input.scope === 'VENUE' ? [] : [...input.courtIds].sort(),
        reason: input.reason,
        note: input.note?.trim() || null,
        localDate: input.localDate,
        allDay: input.allDay,
        startsAt,
        endsAt,
      },
    };
  }

  private async assertNoBookings(
    tx: Prisma.TransactionClient,
    venueId: string,
    courtIds: string[],
    startsAt: Date,
    endsAt: Date,
  ): Promise<void> {
    const rows = await this.repository.findBlockingBookings(
      tx,
      venueId,
      courtIds,
      startsAt,
      endsAt,
      new Date(),
    );
    if (rows.length)
      throw new ConflictException({
        code: 'CLOSURE_BOOKING_CONFLICT',
        message: 'Resolve affected bookings before saving this closure.',
        references: [
          ...new Set(
            rows.map((row) => row.reservation?.reference ?? row.referenceId),
          ),
        ].sort(),
      });
  }
}
