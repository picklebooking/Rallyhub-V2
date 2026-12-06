import { Injectable } from '@nestjs/common';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type {
  ActivityActor,
  AuditBuilder,
} from '../activity-log/activity-log.types';
import type { Venue } from '../generated/prisma/client';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateVenueDto } from './dto/create-venue.dto';
import type { UpdateVenueDto } from './dto/update-venue.dto';
import type { PutVenuePaymentSettingsDto } from './dto/put-venue-payment-settings.dto';

@Injectable()
export class VenuesRepository {
  /**
   * Constructs the `VenuesRepository`.
   *
   * @param {PrismaService} prisma The Prisma service.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}

  /**
   * Finds every venue, newest first.
   *
   * @returns {Promise<Venue[]>} All venues.
   */
  async findAll(): Promise<Venue[]> {
    return this.prisma.db.venue.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Finds every venue a user manages (an active owner or staff membership
   * that is tenant-wide or pinned to that venue), newest first.
   *
   * @param   {string}            userId The user's id.
   * @returns {Promise<Venue[]>}          The venues the user manages.
   */
  async findAllManagedBy(userId: string): Promise<Venue[]> {
    const memberships = await this.prisma.db.tenantMember.findMany({
      where: { userId, isActive: true, role: { in: ['OWNER', 'STAFF'] } },
      select: { tenantId: true, venueId: true },
    });
    if (memberships.length === 0) return [];
    return this.prisma.db.venue.findMany({
      where: {
        OR: memberships.map((member) => ({
          tenantId: member.tenantId,
          ...(member.venueId === null ? {} : { id: member.venueId }),
        })),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Finds every venue belonging to a tenant, newest first.
   *
   * @param   {string}            tenantId The tenant's id.
   * @returns {Promise<Venue[]>}            The tenant's venues.
   */
  async findAllByTenant(tenantId: string): Promise<Venue[]> {
    return this.prisma.db.venue.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Finds a venue by its id.
   *
   * @param   {string}                id The venue's id.
   * @returns {Promise<Venue | null>}    The matching venue, or `null`.
   */
  async findById(id: string): Promise<Venue | null> {
    return this.prisma.db.venue.findUnique({
      where: { id },
    });
  }

  /**
   * Finds a venue by its subdomain slug.
   *
   * @param   {string}                slug The venue's slug.
   * @returns {Promise<Venue | null>}       The matching venue, or `null`.
   */
  async findBySlug(slug: string): Promise<Venue | null> {
    return this.prisma.db.venue.findUnique({
      where: { slug },
    });
  }

  /**
   * Creates a new venue for a tenant.
   *
   * @param   {string}          tenantId The owning tenant's id.
   * @param   {CreateVenueDto}  data     The venue payload.
   * @returns {Promise<Venue>}           The created venue.
   */
  async create(
    tenantId: string,
    data: CreateVenueDto,
    actor: ActivityActor,
    audit: AuditBuilder<Venue>,
  ): Promise<Venue> {
    return this.prisma.db.$transaction(async (tx) => {
      const venue = await tx.venue.create({
        data: {
          tenantId,
          name: data.name,
          slug: data.slug,
          address: data.address,
          city: data.city,
          state: data.state,
          zipCode: data.zipCode,
          country: data.country,
          timezone: data.timezone,
          phone: data.phone,
          email: data.email,
          website: data.website,
          logo: data.logo,
          coverImage: data.coverImage,
          description: data.description,
          courtSetting: data.courtSetting,
          amenities: data.amenities,
          latitude:
            data.latitude == null ? data.latitude : data.latitude.toFixed(6),
          longitude:
            data.longitude == null ? data.longitude : data.longitude.toFixed(6),
          facebookUrl: data.facebookUrl,
          instagramUrl: data.instagramUrl,
        },
      });
      await this.activity.record(tx, actor, audit(venue));
      return venue;
    }, INTERACTIVE_TX_OPTIONS);
  }

  /**
   * Updates an existing venue.
   *
   * @param   {string}         id   The venue's id.
   * @param   {UpdateVenueDto} data The fields to update.
   * @returns {Promise<Venue>}      The updated venue.
   */
  async update(
    id: string,
    tenantId: string,
    data: UpdateVenueDto | PutVenuePaymentSettingsDto,
    actor: ActivityActor,
    audit: AuditBuilder<{ before: Venue; after: Venue }>,
  ): Promise<Venue> {
    return this.prisma.db.$transaction(async (tx) => {
      // The no-op write takes the row lock, so `before` is what we overwrite.
      const before = await tx.venue.update({
        where: { id, tenantId },
        data: { updatedAt: new Date() },
      });
      const after = await tx.venue.update({
        where: { id, tenantId },
        data,
      });
      const entry = audit({ before, after });
      if (entry.before || entry.after)
        await this.activity.record(tx, actor, entry);
      return after;
    }, INTERACTIVE_TX_OPTIONS);
  }

  /**
   * Deletes a venue.
   *
   * @param   {string}         id The venue's id.
   * @returns {Promise<Venue>}    The deleted venue.
   * @throws  {Prisma.PrismaClientKnownRequestError} With code `P2003` if the
   *          venue's courts still have bookings (`Court.venueId`
   *          cascade, but `CourtBooking.courtId` is `onDelete: Restrict`).
   */
  async delete(
    id: string,
    tenantId: string,
    actor: ActivityActor,
    audit: AuditBuilder<Venue>,
  ): Promise<Venue> {
    return this.prisma.db.$transaction(async (tx) => {
      const venue = await tx.venue.delete({ where: { id, tenantId } });
      await this.activity.record(tx, actor, audit(venue));
      return venue;
    }, INTERACTIVE_TX_OPTIONS);
  }

  /**
   * Checks whether a slug is already in use by another venue.
   *
   * @param   {string}           slug The slug to check.
   * @returns {Promise<boolean>}      `true` if a venue already has this slug.
   */
  async slugExists(slug: string): Promise<boolean> {
    const venue = await this.prisma.db.venue.findUnique({
      where: { slug },
      select: { id: true },
    });
    return venue !== null;
  }
}
