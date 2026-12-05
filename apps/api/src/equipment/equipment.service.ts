import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  EquipmentItem,
  EquipmentRentalSettingResponse,
  EquipmentStats,
  PublicEquipmentQuery,
  PublicEquipmentResponse,
  RemoveEquipmentResponse,
  SaveEquipmentRequest,
  VenueEquipmentResponse,
} from '@workspace/shared';
import { Prisma, type Equipment } from '../generated/prisma/client';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AuthorizationService } from '../authorization/authorization.service';
import {
  localParts,
  shiftDate,
  toInstant,
  type LocalDate,
} from '../court-book/booking-rules';
import { equipmentActivity, rentalToggleActivity } from './equipment-activity';
import {
  EquipmentRepository,
  type EquipmentVenue,
} from './equipment.repository';
import {
  MAX_PUBLIC_WINDOW_MS,
  equipmentNameKey,
  lineSubtotal,
  normalizeEquipmentName,
} from './equipment.rules';

export const EQUIPMENT_NAME_TAKEN = 'EQUIPMENT_NAME_TAKEN';

function view(row: Equipment): EquipmentItem {
  return {
    id: row.id,
    venueId: row.venueId,
    name: row.name,
    description: row.description,
    price: row.price.toFixed(2),
    quantity: row.quantity,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function nameTaken(): ConflictException {
  return new ConflictException({
    statusCode: 409,
    code: EQUIPMENT_NAME_TAKEN,
    message: 'This venue already lists equipment with that name.',
  });
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

@Injectable()
export class EquipmentService {
  constructor(
    private readonly repository: EquipmentRepository,
    private readonly authorization: AuthorizationService,
    private readonly activity: ActivityLogService,
  ) {}

  private async managedVenue(
    venueId: string,
    actorId: string,
  ): Promise<EquipmentVenue> {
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
    now = new Date(),
  ): Promise<VenueEquipmentResponse> {
    const venue = await this.managedVenue(venueId, actorId);
    const [items, stats] = await Promise.all([
      this.repository.listLive(venueId),
      this.stats(venue, now),
    ]);
    return {
      enabled: venue.equipmentRentalEnabled,
      items: items.map(view),
      stats,
    };
  }

  async create(
    venueId: string,
    actorId: string,
    input: SaveEquipmentRequest,
  ): Promise<EquipmentItem> {
    const venue = await this.managedVenue(venueId, actorId);
    const record = this.prepare(input);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    try {
      const row = await this.repository.transaction(async (tx) => {
        if (await this.repository.nameTaken(tx, venueId, record.nameKey))
          throw nameTaken();
        const created = await this.repository.create(tx, {
          ...record,
          venueId,
        });
        await this.activity.record(
          tx,
          actor,
          equipmentActivity('EQUIPMENT_CREATED', venue, null, created),
        );
        return created;
      });
      return view(row);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) throw nameTaken();
      throw error;
    }
  }

  async update(
    venueId: string,
    equipmentId: string,
    actorId: string,
    input: SaveEquipmentRequest,
  ): Promise<EquipmentItem> {
    const venue = await this.managedVenue(venueId, actorId);
    const record = this.prepare(input);
    return this.change(venue, equipmentId, actorId, record, true);
  }

  async setActive(
    venueId: string,
    equipmentId: string,
    actorId: string,
    isActive: boolean,
  ): Promise<EquipmentItem> {
    const venue = await this.managedVenue(venueId, actorId);
    return this.change(venue, equipmentId, actorId, { isActive }, false);
  }

  async remove(
    venueId: string,
    equipmentId: string,
    actorId: string,
  ): Promise<RemoveEquipmentResponse> {
    const venue = await this.managedVenue(venueId, actorId);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    return this.repository.transaction(async (tx) => {
      // Same row lock checkout takes, so a booking cannot slip in between the
      // rental count and the delete.
      if (!(await this.repository.lockLive(tx, venueId, equipmentId)))
        throw new NotFoundException('Equipment not found');
      const original = (await this.repository.findLive(
        tx,
        venueId,
        equipmentId,
      ))!;
      const rented = (await this.repository.countRentals(tx, equipmentId)) > 0;
      if (rented)
        await this.repository.update(tx, equipmentId, {
          archivedAt: new Date(),
          isActive: false,
        });
      else await this.repository.delete(tx, equipmentId);
      const outcome = rented ? 'archived' : 'removed';
      await this.activity.record(
        tx,
        actor,
        equipmentActivity('EQUIPMENT_REMOVED', venue, original, null, {
          outcome,
        }),
      );
      return { outcome };
    });
  }

  async setRentalEnabled(
    venueId: string,
    actorId: string,
    enabled: boolean,
  ): Promise<EquipmentRentalSettingResponse> {
    const venue = await this.managedVenue(venueId, actorId);
    if (venue.equipmentRentalEnabled === enabled) return { enabled };
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const after = await this.repository.transaction(async (tx) => {
      const updated = await this.repository.setRentalEnabled(
        tx,
        venueId,
        enabled,
      );
      await this.activity.record(
        tx,
        actor,
        rentalToggleActivity(venue, updated),
      );
      return updated;
    });
    return { enabled: after.equipmentRentalEnabled };
  }

  /** Player-facing catalog: only rentable items, only name, price and free units. */
  async publicCatalog(
    slug: string,
    query: PublicEquipmentQuery,
    now = new Date(),
  ): Promise<PublicEquipmentResponse> {
    const window = this.publicWindow(query);
    const venue = await this.repository.findPublicVenue(slug);
    if (!venue) throw new NotFoundException('Venue not found');
    if (!venue.equipmentRentalEnabled) return { enabled: false, items: [] };
    const items = await this.repository.listRentable(venue.id);
    const held = window
      ? await this.repository.heldUnitsByItem(
          items.map((item) => item.id),
          window.startsAt,
          window.endsAt,
          now,
        )
      : new Map<string, number>();
    return {
      enabled: true,
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        price: item.price.toFixed(2),
        available: Math.max(0, item.quantity - (held.get(item.id) ?? 0)),
      })),
    };
  }

  private publicWindow(
    query: PublicEquipmentQuery,
  ): { startsAt: Date; endsAt: Date } | null {
    if (!query.start && !query.end) return null;
    if (!query.start || !query.end)
      throw new BadRequestException('Send both start and end, or neither');
    const startsAt = new Date(query.start);
    const endsAt = new Date(query.end);
    if (
      Number.isNaN(+startsAt) ||
      Number.isNaN(+endsAt) ||
      endsAt <= startsAt ||
      +endsAt - +startsAt > MAX_PUBLIC_WINDOW_MS
    )
      throw new BadRequestException(
        'End must be after start and within 7 days of it',
      );
    return { startsAt, endsAt };
  }

  private async change(
    venue: EquipmentVenue,
    equipmentId: string,
    actorId: string,
    data: Prisma.EquipmentUncheckedUpdateInput & { nameKey?: string },
    renamable: boolean,
  ): Promise<EquipmentItem> {
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    try {
      const row = await this.repository.transaction(async (tx) => {
        const original = await this.repository.findLive(
          tx,
          venue.id,
          equipmentId,
        );
        if (!original) throw new NotFoundException('Equipment not found');
        if (
          renamable &&
          data.nameKey &&
          data.nameKey !== original.nameKey &&
          (await this.repository.nameTaken(
            tx,
            venue.id,
            data.nameKey,
            equipmentId,
          ))
        )
          throw nameTaken();
        const updated = await this.repository.update(tx, equipmentId, data);
        const entry = equipmentActivity(
          'EQUIPMENT_UPDATED',
          venue,
          original,
          updated,
        );
        if (entry.before || entry.after)
          await this.activity.record(tx, actor, entry);
        return updated;
      });
      return view(row);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) throw nameTaken();
      throw error;
    }
  }

  private prepare(input: SaveEquipmentRequest) {
    const name = normalizeEquipmentName(input.name);
    if (!name) throw new BadRequestException('Enter a name');
    return {
      name,
      nameKey: equipmentNameKey(name),
      description: input.description?.trim() || null,
      price: new Prisma.Decimal(input.price),
      quantity: input.quantity,
      isActive: input.isActive,
    };
  }

  private async stats(
    venue: EquipmentVenue,
    now: Date,
  ): Promise<EquipmentStats> {
    const local = localParts(now, venue.timezone);
    const today: LocalDate = {
      year: local.year,
      month: local.month,
      day: local.day,
    };
    const monthStart: LocalDate = { ...today, day: 1 };
    const nextMonth: LocalDate =
      today.month === 12
        ? { year: today.year + 1, month: 1, day: 1 }
        : { year: today.year, month: today.month + 1, day: 1 };
    const [totalItems, unitsOutToday, lines] = await Promise.all([
      this.repository.countLive(venue.id),
      this.repository.unitsOut(
        venue.id,
        toInstant(today, 0, venue.timezone),
        toInstant(shiftDate(today, 1), 0, venue.timezone),
        now,
      ),
      this.repository.confirmedLines(
        venue.id,
        toInstant(monthStart, 0, venue.timezone),
        toInstant(nextMonth, 0, venue.timezone),
      ),
    ]);
    const revenue = lines.reduce(
      (sum, line) =>
        sum.plus(lineSubtotal(line.unitPriceSnapshot, line.quantity)),
      new Prisma.Decimal(0),
    );
    return {
      totalItems,
      unitsOutToday,
      revenueThisMonth: revenue.toFixed(2),
    };
  }
}
