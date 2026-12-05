import { Injectable } from '@nestjs/common';
import type {
  Equipment,
  Prisma,
  ReservationEquipment,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';
import {
  holdingReservationWhere,
  peakConcurrentUnits,
  type HeldInterval,
} from './equipment.rules';

export type EquipmentVenue = {
  id: string;
  tenantId: string;
  name: string;
  timezone: string;
  equipmentRentalEnabled: boolean;
};

const VENUE_SELECT = {
  id: true,
  tenantId: true,
  name: true,
  timezone: true,
  equipmentRentalEnabled: true,
} satisfies Prisma.VenueSelect;

const LIVE_ITEM = { archivedAt: null } satisfies Prisma.EquipmentWhereInput;

@Injectable()
export class EquipmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.db.$transaction(work, INTERACTIVE_TX_OPTIONS);
  }

  findVenue(venueId: string): Promise<EquipmentVenue | null> {
    return this.prisma.db.venue.findUnique({
      where: { id: venueId },
      select: VENUE_SELECT,
    });
  }

  /** Only venues players can book (active venue and tenant). */
  findPublicVenue(slug: string): Promise<EquipmentVenue | null> {
    return this.prisma.db.venue.findFirst({
      where: { slug, status: 'ACTIVE', tenant: { status: 'ACTIVE' } },
      select: VENUE_SELECT,
    });
  }

  listLive(venueId: string): Promise<Equipment[]> {
    return this.prisma.db.equipment.findMany({
      where: { venueId, ...LIVE_ITEM },
      orderBy: [{ nameKey: 'asc' }, { id: 'asc' }],
    });
  }

  listRentable(venueId: string): Promise<Equipment[]> {
    return this.prisma.db.equipment.findMany({
      where: { venueId, ...LIVE_ITEM, isActive: true },
      orderBy: [{ nameKey: 'asc' }, { id: 'asc' }],
    });
  }

  /** Held units per item for a window. A read-only view; checkout re-checks under lock. */
  /** Peak concurrent units held per item within the window. */
  async heldUnitsByItem(
    equipmentIds: string[],
    startsAt: Date,
    endsAt: Date,
    now: Date,
  ): Promise<Map<string, number>> {
    if (!equipmentIds.length) return new Map();
    const rentals = await this.prisma.db.reservationEquipment.findMany({
      where: {
        equipmentId: { in: equipmentIds },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
        reservation: { is: holdingReservationWhere(now) },
      },
      select: {
        equipmentId: true,
        startsAt: true,
        endsAt: true,
        quantity: true,
      },
    });
    const byItem = new Map<string, HeldInterval[]>();
    for (const rental of rentals) {
      const list = byItem.get(rental.equipmentId) ?? [];
      list.push(rental);
      byItem.set(rental.equipmentId, list);
    }
    return new Map(
      [...byItem].map(([id, list]) => [
        id,
        peakConcurrentUnits(list, startsAt, endsAt),
      ]),
    );
  }

  findLive(
    tx: Prisma.TransactionClient,
    venueId: string,
    id: string,
  ): Promise<Equipment | null> {
    return tx.equipment.findFirst({ where: { id, venueId, ...LIVE_ITEM } });
  }

  /** Row lock that serializes with checkout's equipment locks. */
  async lockLive(
    tx: Prisma.TransactionClient,
    venueId: string,
    id: string,
  ): Promise<boolean> {
    const locked = await tx.equipment.updateMany({
      where: { id, venueId, ...LIVE_ITEM },
      data: { updatedAt: new Date() },
    });
    return locked.count === 1;
  }

  nameTaken(
    tx: Prisma.TransactionClient,
    venueId: string,
    nameKey: string,
    exceptId?: string,
  ): Promise<number> {
    return tx.equipment.count({
      where: {
        venueId,
        nameKey,
        ...LIVE_ITEM,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
    });
  }

  create(
    tx: Prisma.TransactionClient,
    data: Prisma.EquipmentUncheckedCreateInput,
  ): Promise<Equipment> {
    return tx.equipment.create({ data });
  }

  update(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.EquipmentUncheckedUpdateInput,
  ): Promise<Equipment> {
    return tx.equipment.update({ where: { id }, data });
  }

  countRentals(tx: Prisma.TransactionClient, id: string): Promise<number> {
    return tx.reservationEquipment.count({ where: { equipmentId: id } });
  }

  async delete(tx: Prisma.TransactionClient, id: string): Promise<void> {
    await tx.equipment.delete({ where: { id } });
  }

  async setRentalEnabled(
    tx: Prisma.TransactionClient,
    venueId: string,
    enabled: boolean,
  ): Promise<EquipmentVenue> {
    return tx.venue.update({
      where: { id: venueId },
      data: { equipmentRentalEnabled: enabled },
      select: VENUE_SELECT,
    });
  }

  countLive(venueId: string): Promise<number> {
    return this.prisma.db.equipment.count({
      where: { venueId, ...LIVE_ITEM },
    });
  }

  async unitsOut(
    venueId: string,
    startsAt: Date,
    endsAt: Date,
    now: Date,
  ): Promise<number> {
    const held = await this.prisma.db.reservationEquipment.aggregate({
      _sum: { quantity: true },
      where: {
        equipment: { venueId },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
        reservation: { is: holdingReservationWhere(now) },
      },
    });
    return held._sum.quantity ?? 0;
  }

  /** Lines on confirmed reservations starting in [from, to). Bounded by one venue-month. */
  confirmedLines(
    venueId: string,
    from: Date,
    to: Date,
  ): Promise<Pick<ReservationEquipment, 'unitPriceSnapshot' | 'quantity'>[]> {
    return this.prisma.db.reservationEquipment.findMany({
      where: {
        equipment: { venueId },
        startsAt: { gte: from, lt: to },
        reservation: { is: { status: 'CONFIRMED' } },
      },
      select: { unitPriceSnapshot: true, quantity: true },
    });
  }
}
