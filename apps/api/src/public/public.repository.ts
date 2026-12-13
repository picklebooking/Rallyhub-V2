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
  logo: true,
  description: true,
  courtSetting: true,
  amenities: true,
  latitude: true,
  longitude: true,
  facebookUrl: true,
  instagramUrl: true,
  phone: true,
  email: true,
  timezone: true,
  hourlyRate: true,
  eveningRate: true,
  eveningStartsAtMinute: true,
  paymentQrKey: true,
  bookingsPausedAt: true,
  courts: {
    select: {
      id: true,
      name: true,
      status: true,
      placement: true,
      isPremium: true,
      hourlyRate: true,
      eveningRate: true,
    },
    orderBy: { id: 'asc' },
  },
  bookingSettings: {
    select: {
      minDurationHours: true,
      maxDurationHours: true,
      horizonDays: true,
      startAlignment: true,
      openingHours: {
        select: {
          weekday: true,
          opensAtMinute: true,
          closesAtMinute: true,
          isOpen24Hours: true,
        },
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
      },
      select: { courtId: true, referenceId: true },
    });
    const publicGames = new Set(
      games.map((g) => `${g.courtId}:${g.referenceId}`),
    );
    const closures = await this.prisma.db.venueClosure.findMany({
      where: {
        venueId,
        removedAt: null,
        startsAt: { lt: end },
        endsAt: { gt: start },
      },
      select: { scope: true, courtIds: true, startsAt: true, endsAt: true },
    });
    const courts = closures.some((closure) => closure.scope === 'VENUE')
      ? await this.prisma.db.court.findMany({
          where: { venueId },
          select: { id: true },
        })
      : [];
    const closed = closures.flatMap((closure) =>
      (closure.scope === 'VENUE'
        ? courts.map((court) => court.id)
        : closure.courtIds
      ).map((courtId) => ({
        courtId,
        start: closure.startsAt,
        end: closure.endsAt,
        kind: 'closed' as const,
      })),
    );
    const booked: OccupiedRange[] = schedules.map((s) => ({
      courtId: s.courtId,
      start: s.bookedDate,
      end: s.dateTimeVacant,
      kind: publicGames.has(`${s.courtId}:${s.referenceId}`)
        ? 'openplay'
        : s.reservation && s.reservation.status !== 'CONFIRMED'
          ? 'held'
          : 'booked',
    }));
    return [...booked, ...closed];
  }
}
