import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CourtResponse, GetAllCourtsResponse } from '@workspace/shared';
import type { Court, Venue } from '../generated/prisma/client';
import { Prisma } from '../generated/prisma/client';
import type { CreateCourtDto } from './dto/create-court.dto';
import type { UpdateCourtDto } from './dto/update-court.dto';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AuthorizationService } from '../authorization/authorization.service';
import { VenuesRepository } from '../venues/venues.repository';
import { CourtsRepository } from './courts.repository';
import { courtActivity } from './court-activity';
import { courtPricingChange } from './court-pricing';
import { VenueActivationService } from '../venues/venue-activation.service';

/** Postgres foreign-key-violation code, surfaced by Prisma as `P2003`. */
const FOREIGN_KEY_VIOLATION = 'P2003';

@Injectable()
export class CourtsService {
  /**
   * Constructs the `CourtsService`.
   *
   * @param {CourtsRepository} courtsRepository The repository for courts.
   */
  constructor(
    private readonly courtsRepository: CourtsRepository,
    private readonly venuesRepository: VenuesRepository,
    private readonly authorizationService: AuthorizationService,
    private readonly venueActivation: VenueActivationService,
    private readonly activity: ActivityLogService,
  ) {}

  /**
   * Lists every court belonging to a venue, newest first.
   *
   * @param   {string}                        actorId The caller's user id.
   * @param   {string}                        venueId The venue's id.
   * @returns {Promise<GetAllCourtsResponse>}          The venue's courts.
   */
  async findAllByVenue(
    actorId: string,
    venueId: string,
  ): Promise<GetAllCourtsResponse> {
    await this.assertCanManageVenue(actorId, venueId);
    const courts = await this.courtsRepository.findAllByVenue(venueId);
    return {
      courts: courts.map((court) => this.toCourtResponse(court)),
    };
  }

  /**
   * Finds a court by its id.
   *
   * @param   {string}                 actorId The caller's user id.
   * @param   {string}                 id      The court's id.
   * @returns {Promise<CourtResponse>}         The matching court.
   * @throws  {NotFoundException}              When no court has this id.
   * @throws  {ForbiddenException}             When the caller cannot manage its venue.
   */
  async findById(actorId: string, id: string): Promise<CourtResponse> {
    const court = await this.courtsRepository.findById(id);

    if (!court) {
      throw new NotFoundException(`Court with id "${id}" not found`);
    }

    await this.assertCanManageVenue(actorId, court.venueId);

    return this.toCourtResponse(court);
  }

  /**
   * Creates a new court for a venue.
   *
   * @param   {string}                venueId The venue's id.
   * @param   {CreateCourtDto}        dto     The court payload.
   * @returns {Promise<CourtResponse>}        The created court.
   */
  async create(
    actorId: string,
    venueId: string,
    dto: CreateCourtDto,
  ): Promise<CourtResponse> {
    const venue = await this.assertCanManageVenue(actorId, venueId);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const court = await this.courtsRepository.create(
      venueId,
      {
        ...dto,
        ...courtPricingChange(
          { isPremium: false, hourlyRate: null, eveningRate: null },
          dto,
        ),
      },
      actor,
      ({ before, after }) =>
        courtActivity('COURT_CREATED', venue, before, after),
    );
    await this.venueActivation.activateIfReady(venueId, actor);
    return this.toCourtResponse(court);
  }

  /**
   * Updates an existing court.
   *
   * @param   {string}                id  The court's id.
   * @param   {UpdateCourtDto}        dto The fields to update.
   * @returns {Promise<CourtResponse>}     The updated court.
   * @throws  {NotFoundException}          When no court has this id.
   */
  async update(
    actorId: string,
    id: string,
    dto: UpdateCourtDto,
  ): Promise<CourtResponse> {
    const existing = await this.courtsRepository.findById(id);

    if (!existing) {
      throw new NotFoundException(`Court with id "${id}" not found`);
    }

    const venue = await this.assertCanManageVenue(actorId, existing.venueId);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const court = await this.courtsRepository.update(
      id,
      existing.venueId,
      (before) => ({ ...dto, ...courtPricingChange(before, dto) }),
      actor,
      ({ before, after }) =>
        courtActivity('COURT_UPDATED', venue, before, after),
    );
    await this.venueActivation.activateIfReady(existing.venueId, actor);
    return this.toCourtResponse(court);
  }

  /**
   * Deletes a court.
   *
   * A court with existing bookings cannot be deleted — `Court.id` is
   * `onDelete: Restrict` on `CourtBooking.courtId` specifically so booking
   * history is never silently lost. That DB-level rejection is caught here
   * and turned into a clear, actionable error instead of a raw Prisma
   * exception.
   *
   * @param   {string}        id The court's id.
   * @returns {Promise<void>}
   * @throws  {NotFoundException} When no court has this id.
   * @throws  {ConflictException} When the court still has bookings.
   */
  async delete(actorId: string, id: string): Promise<void> {
    const existing = await this.courtsRepository.findById(id);

    if (!existing) {
      throw new NotFoundException(`Court with id "${id}" not found`);
    }

    const venue = await this.assertCanManageVenue(actorId, existing.venueId);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);

    try {
      await this.courtsRepository.delete(
        id,
        existing.venueId,
        actor,
        ({ before, after }) =>
          courtActivity('COURT_DELETED', venue, before, after),
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === FOREIGN_KEY_VIOLATION
      ) {
        throw new ConflictException(
          'This court still has bookings and cannot be deleted. Cancel or reassign its bookings first.',
        );
      }

      throw error;
    }
  }

  private async assertCanManageVenue(
    actorId: string,
    venueId: string,
  ): Promise<Venue> {
    const venue = await this.venuesRepository.findById(venueId);
    if (!venue) {
      throw new NotFoundException(`Venue with id "${venueId}" not found`);
    }
    await this.authorizationService.assertCanManageVenue(
      actorId,
      venue.tenantId,
      venueId,
    );
    return venue;
  }

  /**
   * Maps a Prisma `Court` record to its public API shape.
   *
   * @param   {Court}         court The raw court record.
   * @returns {CourtResponse}       The public-facing court shape.
   */
  private toCourtResponse(court: Court): CourtResponse {
    return {
      id: court.id,
      venueId: court.venueId,
      name: court.name,
      status: court.status,
      placement: court.placement,
      isPremium: court.isPremium,
      hourlyRate: court.hourlyRate?.toFixed(2) ?? null,
      eveningRate: court.eveningRate?.toFixed(2) ?? null,
      createdAt: court.createdAt.toISOString(),
      updatedAt: court.updatedAt.toISOString(),
    };
  }
}
