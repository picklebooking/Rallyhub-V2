import { Injectable } from '@nestjs/common';
import type {
  BookingRules,
  BookingSettingsRecord,
} from '../court-book/booking-rules';
import { weeklyWindowsToRows } from '../court-book/booking-rules';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type {
  ActivityActor,
  AuditBuilder,
} from '../activity-log/activity-log.types';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';
import { PrismaService } from '../prisma/prisma.service';

const settingsSelect = {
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
} as const;

@Injectable()
export class VenueBookingSettingsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}

  findByVenueId(venueId: string): Promise<BookingSettingsRecord | null> {
    return this.prisma.db.venueBookingSettings.findUnique({
      where: { venueId },
      select: settingsSelect,
    });
  }

  replace(
    venueId: string,
    rules: BookingRules,
    actor: ActivityActor,
    audit: AuditBuilder<{
      before: BookingSettingsRecord | null;
      after: BookingSettingsRecord;
    }>,
  ): Promise<BookingSettingsRecord> {
    return this.prisma.db.$transaction(async (tx) => {
      // Serialize edits per venue so `before` is what this write replaces.
      await tx.venue.update({
        where: { id: venueId },
        data: { updatedAt: new Date() },
      });
      const before = await tx.venueBookingSettings.findUnique({
        where: { venueId },
        select: settingsSelect,
      });
      const { weeklyWindows, ...scalars } = rules;
      const settings = await tx.venueBookingSettings.upsert({
        where: { venueId },
        create: { venueId, ...scalars },
        update: scalars,
      });
      await tx.venueOpeningHours.deleteMany({
        where: { settingsId: settings.id },
      });
      const rows = weeklyWindowsToRows(weeklyWindows);
      await tx.venueOpeningHours.createMany({
        data: rows.map((row) => ({ settingsId: settings.id, ...row })),
      });
      const after = await tx.venueBookingSettings.findUniqueOrThrow({
        where: { venueId },
        select: settingsSelect,
      });
      const entry = audit({ before, after });
      if (entry.before || entry.after)
        await this.activity.record(tx, actor, entry);
      return after;
    }, INTERACTIVE_TX_OPTIONS);
  }

  async deleteByVenueId(
    venueId: string,
    actor: ActivityActor,
    audit: AuditBuilder<{ before: BookingSettingsRecord }>,
  ): Promise<void> {
    await this.prisma.db.$transaction(async (tx) => {
      await tx.venue.update({
        where: { id: venueId },
        data: { updatedAt: new Date() },
      });
      const before = await tx.venueBookingSettings.findUnique({
        where: { venueId },
        select: settingsSelect,
      });
      if (!before) return;
      await tx.venueBookingSettings.deleteMany({ where: { venueId } });
      const entry = audit({ before });
      if (entry.before || entry.after)
        await this.activity.record(tx, actor, entry);
    }, INTERACTIVE_TX_OPTIONS);
  }
}
