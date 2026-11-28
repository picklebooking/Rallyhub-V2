import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { blockingScheduleWhere } from '../court-book/court-book.repository';
import { openPlayViewableWhere } from '../open-play/open-play.repository';
import type { OccupiedRange } from './availability';

const VENUE_SELECT = {
  id: true,
  slug: true,
  name: true,
  address: true,
  city: true,
  coverImage: true,
  description: true,
  phone: true,
  email: true,
  timezone: true,
  hourlyRate: true,
  eveningRate: true,
  eveningStartsAtMinute: true,
  paymentQrKey: true,
  courts: {
    select: { id: true, name: true, status: true },
    orderBy: { id: 'asc' },
  },
  bookingSettings: {
    select: {
      minDurationHours: true,
      maxDurationHours: true,
      horizonDays: true,
      startAlignment: true,
      openingHours: {
        select: { weekday: true, opensAtMinute: true, closesAtMinute: true },
      },
    },
  },
} satisfies Prisma.VenueSelect;
export type PublicVenueRecord = Prisma.VenueGetPayload<{
  select: typeof VENUE_SELECT;
}>;
const ACTIVE_VENUE = {
  status: 'ACTIVE',
  tenant: { status: 'ACTIVE' },
} satisfies Prisma.VenueWhereInput;

@Injectable()
export class PublicRepository {
  constructor(private readonly prisma: PrismaService) {}

  listVenues(): Promise<PublicVenueRecord[]> {
    return this.prisma.db.venue.findMany({
      where: ACTIVE_VENUE,
      select: VENUE_SELECT,
      orderBy: { name: 'asc' },
    });
  }

  findVenue(slug: string): Promise<PublicVenueRecord | null> {
    return this.prisma.db.venue.findFirst({
      where: { ...ACTIVE_VENUE, slug },
      select: VENUE_SELECT,
    });
  }

  async occupancy(
    venueId: string,
    start: Date,
    end: Date,
    now: Date,
  ): Promise<OccupiedRange[]> {
    const schedules = await this.prisma.db.courtSchedule.findMany({
      where: {
        venueId,
        bookedDate: { lt: end },
        dateTimeVacant: { gt: start },
        ...blockingScheduleWhere(now),
      },
      select: {
        courtId: true,
        referenceId: true,
        bookedDate: true,
        dateTimeVacant: true,
        reservation: { select: { status: true } },
      },
    });
    const games = await this.prisma.db.courtBooking.findMany({
      where: {
        ...openPlayViewableWhere(),
        venueId,
        isOpenPlayPublic: true,
        referenceId: { in: schedules.map((s) => s.referenceId) },
        OR: [
          { reservationId: null },
          { reservation: { is: { status: 'CONFIRMED' } } },
        ],
      },
      select: { courtId: true, referenceId: true },
    });
    const publicGames = new Set(
      games.map((g) => `${g.courtId}:${g.referenceId}`),
    );
    return schedules.map((s) => ({
      courtId: s.courtId,
      start: s.bookedDate,
      end: s.dateTimeVacant,
      kind: publicGames.has(`${s.courtId}:${s.referenceId}`)
        ? 'openplay'
        : s.reservation && s.reservation.status !== 'CONFIRMED'
          ? 'held'
          : 'booked',
    }));
  }
}
