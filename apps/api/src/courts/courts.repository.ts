import { ConflictException, Injectable } from '@nestjs/common';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type {
  ActivityActor,
  AuditBuilder,
} from '../activity-log/activity-log.types';
import type { Court } from '../generated/prisma/client';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateCourtDto } from './dto/create-court.dto';
import type { UpdateCourtDto } from './dto/update-court.dto';

@Injectable()
export class CourtsRepository {
  /**
   * Constructs the `CourtsRepository`.
   *
   * @param {PrismaService} prisma The Prisma service.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}

  /**
   * Finds every court belonging to a venue, newest first.
   *
   * @param   {string}             venueId The venue's id.
   * @returns {Promise<Court[]>}           The venue's courts.
   */
  async findAllByVenue(venueId: string): Promise<Court[]> {
    return this.prisma.db.court.findMany({
      where: { venueId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Finds a court by its id.
   *
   * @param   {string}                id The court's id.
   * @returns {Promise<Court | null>}    The matching court, or `null`.
   */
  async findById(id: string): Promise<Court | null> {
    return this.prisma.db.court.findUnique({
      where: { id },
    });
  }

  /**
   * Creates a new court for a venue.
   *
   * @param   {string}          venueId  The owning venue's id.
   * @param   {CreateCourtDto}  data     The court payload.
   * @returns {Promise<Court>}           The created court.
   */
  async create(
    venueId: string,
    data: CreateCourtDto,
    actor: ActivityActor,
    audit: AuditBuilder<{ before: null; after: Court }>,
  ): Promise<Court> {
    return this.prisma.db.$transaction(async (tx) => {
      const venueBefore = await tx.venue.findUniqueOrThrow({
        where: { id: venueId },
        select: { tenantId: true },
      });
      await tx.tenant.update({
        where: { id: venueBefore.tenantId },
        data: { updatedAt: new Date() },
      });
      const venue = await tx.venue.findFirstOrThrow({
        where: { id: venueId, tenantId: venueBefore.tenantId },
      });
      if (venue.status === 'INACTIVE')
        throw new ConflictException('This venue is closed.');
      const court = await tx.court.create({
        data: {
          venueId,
          name: data.name,
          placement: data.placement,
          isPremium: data.isPremium,
          hourlyRate: data.hourlyRate,
          eveningRate: data.eveningRate,
        },
      });
      await this.activity.record(
        tx,
        actor,
        audit({ before: null, after: court }),
      );
      return court;
    }, INTERACTIVE_TX_OPTIONS);
  }

  /**
   * Updates an existing court.
   *
   * @param   {string}         id   The court's id.
   * @param   {Function}       patch Builds the fields to write from the locked
   *          row, so checks across fields can't race another update.
   * @returns {Promise<Court>}      The updated court.
   */
  async update(
    id: string,
    venueId: string,
    patch: (before: Court) => UpdateCourtDto,
    actor: ActivityActor,
    audit: AuditBuilder<{ before: Court; after: Court }>,
  ): Promise<Court> {
    return this.prisma.db.$transaction(async (tx) => {
      // The no-op write takes the row lock, so `before` is what we overwrite.
      const before = await tx.court.update({
        where: { id, venueId },
        data: { updatedAt: new Date() },
      });
      const after = await tx.court.update({
        where: { id, venueId },
        data: patch(before),
      });
      const entry = audit({ before, after });
      if (entry.before || entry.after)
        await this.activity.record(tx, actor, entry);
      return after;
    }, INTERACTIVE_TX_OPTIONS);
  }

  /**
   * Deletes a court.
   *
   * @param   {string}          id The court's id.
   * @returns {Promise<Court>}     The deleted court.
   * @throws  {Prisma.PrismaClientKnownRequestError} With code `P2003` if the
   *          court still has bookings (the FK is `onDelete: Restrict`).
   */
  async delete(
    id: string,
    venueId: string,
    actor: ActivityActor,
    audit: AuditBuilder<{ before: Court; after: null }>,
  ): Promise<Court> {
    return this.prisma.db.$transaction(async (tx) => {
      const court = await tx.court.delete({ where: { id, venueId } });
      await this.activity.record(
        tx,
        actor,
        audit({ before: court, after: null }),
      );
      return court;
    }, INTERACTIVE_TX_OPTIONS);
  }
}
