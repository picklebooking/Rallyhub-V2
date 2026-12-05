import type { ReservationEquipmentRequest } from '@workspace/shared';
import { Prisma } from '../generated/prisma/client';
import { ReservationRejected } from '../reservations/reservation-types';
import { holdingReservationWhere, lineSubtotal } from './equipment.rules';

/**
 * Row-locks equipment in a global id order. Every writer that changes held
 * units or stock takes these locks after any court locks, so two checkouts
 * cannot both take the last unit.
 */
export async function lockEquipment(
  tx: Prisma.TransactionClient,
  args: { equipmentIds: string[]; venueId: string; now: Date },
): Promise<void> {
  for (const id of [...new Set(args.equipmentIds)].sort()) {
    const locked = await tx.equipment.updateMany({
      where: { id, venueId: args.venueId },
      data: { updatedAt: args.now },
    });
    if (locked.count !== 1)
      throw new ReservationRejected({
        kind: 'EQUIPMENT_UNAVAILABLE',
        equipmentId: id,
      });
  }
}

/** Units of one item held by other live reservations overlapping the window. */
export async function heldUnits(
  tx: Prisma.TransactionClient,
  args: {
    equipmentId: string;
    startsAt: Date;
    endsAt: Date;
    now: Date;
    excludeReservationId?: string;
  },
): Promise<number> {
  const held = await tx.reservationEquipment.aggregate({
    _sum: { quantity: true },
    where: {
      equipmentId: args.equipmentId,
      startsAt: { lt: args.endsAt },
      endsAt: { gt: args.startsAt },
      reservation: { is: holdingReservationWhere(args.now) },
      ...(args.excludeReservationId
        ? { reservationId: { not: args.excludeReservationId } }
        : {}),
    },
  });
  return held._sum.quantity ?? 0;
}

export type PricedEquipmentLine = {
  equipmentId: string;
  nameSnapshot: string;
  unitPriceSnapshot: Prisma.Decimal;
  quantity: number;
};

/**
 * Locks, validates and prices a cart's equipment inside the reservation
 * transaction. The caller must already hold its court locks. Throws
 * ReservationRejected so the whole cart rolls back.
 */
export async function lockAndPriceEquipment(
  tx: Prisma.TransactionClient,
  args: {
    venue: { id: string; equipmentRentalEnabled: boolean };
    requests: readonly ReservationEquipmentRequest[];
    startsAt: Date;
    endsAt: Date;
    now: Date;
  },
): Promise<{ lines: PricedEquipmentLine[]; subtotal: Prisma.Decimal }> {
  const requests = args.requests.filter((r) => r.quantity > 0);
  if (!requests.length) return { lines: [], subtotal: new Prisma.Decimal(0) };
  if (!args.venue.equipmentRentalEnabled)
    throw new ReservationRejected({ kind: 'EQUIPMENT_DISABLED' });
  await lockEquipment(tx, {
    equipmentIds: requests.map((r) => r.equipmentId),
    venueId: args.venue.id,
    now: args.now,
  });
  const items = await tx.equipment.findMany({
    where: {
      id: { in: requests.map((r) => r.equipmentId) },
      venueId: args.venue.id,
      isActive: true,
      archivedAt: null,
    },
    select: { id: true, name: true, price: true, quantity: true },
  });
  const byId = new Map(items.map((item) => [item.id, item]));
  const lines: PricedEquipmentLine[] = [];
  let subtotal = new Prisma.Decimal(0);
  for (const request of requests) {
    const item = byId.get(request.equipmentId);
    if (!item)
      throw new ReservationRejected({
        kind: 'EQUIPMENT_UNAVAILABLE',
        equipmentId: request.equipmentId,
      });
    const held = await heldUnits(tx, {
      equipmentId: item.id,
      startsAt: args.startsAt,
      endsAt: args.endsAt,
      now: args.now,
    });
    if (held + request.quantity > item.quantity)
      throw new ReservationRejected({
        kind: 'EQUIPMENT_UNAVAILABLE',
        equipmentId: item.id,
      });
    lines.push({
      equipmentId: item.id,
      nameSnapshot: item.name,
      unitPriceSnapshot: item.price,
      quantity: request.quantity,
    });
    subtotal = subtotal.plus(lineSubtotal(item.price, request.quantity));
  }
  return { lines, subtotal };
}

/**
 * Reviving an expired hold: its units were released, so another booking may
 * have taken them. Locks the reservation's items and rechecks stock.
 * Catalog edits after booking (price, active flag) do not void a paid line.
 */
export async function recheckReservationEquipment(
  tx: Prisma.TransactionClient,
  args: { reservationId: string; venueId: string; now: Date },
): Promise<boolean> {
  const lines = await tx.reservationEquipment.findMany({
    where: { reservationId: args.reservationId },
    select: {
      equipmentId: true,
      quantity: true,
      startsAt: true,
      endsAt: true,
    },
  });
  if (!lines.length) return true;
  await lockEquipment(tx, {
    equipmentIds: lines.map((line) => line.equipmentId),
    venueId: args.venueId,
    now: args.now,
  });
  const stock = await tx.equipment.findMany({
    where: { id: { in: lines.map((line) => line.equipmentId) } },
    select: { id: true, quantity: true },
  });
  const quantities = new Map(stock.map((item) => [item.id, item.quantity]));
  for (const line of lines) {
    const held = await heldUnits(tx, {
      equipmentId: line.equipmentId,
      startsAt: line.startsAt,
      endsAt: line.endsAt,
      now: args.now,
      excludeReservationId: args.reservationId,
    });
    if (held + line.quantity > (quantities.get(line.equipmentId) ?? 0))
      return false;
  }
  return true;
}
