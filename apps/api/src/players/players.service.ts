import { Injectable, NotFoundException } from '@nestjs/common';
import type { VenuePlayersResponse } from '@workspace/shared';
import { AuthorizationService } from '../authorization/authorization.service';
import { PlayersRepository } from './players.repository';
import {
  groupPlayers,
  selectPlayers,
  publicPlayer,
  bookedCents,
  bookedAmount,
} from './players.rules';
import { PlayersQueryDto } from './dto/players-query.dto';
import { csvCell, csvLocalDate } from '../reservations/reservation-csv';
@Injectable()
export class PlayersService {
  constructor(
    private readonly repository: PlayersRepository,
    private readonly authorization: AuthorizationService,
  ) {}
  private async read(venueId: string, userId: string, query: PlayersQueryDto) {
    const venue = await this.repository.findVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      userId,
      venue.tenantId,
      venue.id,
    );
    const now = new Date();
    const players = groupPlayers(
      await this.repository.list(venue.id, venue.tenantId),
      now,
    );
    return {
      venue,
      players,
      selected: selectPlayers(players, {
        tab: query.tab ?? 'all',
        search: query.search ?? '',
        now,
      }),
    };
  }
  async list(
    venueId: string,
    userId: string,
    query: PlayersQueryDto,
  ): Promise<VenuePlayersResponse> {
    const { venue, players, selected } = await this.read(
      venueId,
      userId,
      query,
    );
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    return {
      timezone: venue.timezone,
      players: selected
        .slice((page - 1) * pageSize, page * pageSize)
        .map(publicPlayer),
      page,
      pageSize,
      total: selected.length,
      stats: {
        totalPlayers: players.length,
        totalBooked: bookedAmount(
          players.reduce((sum, p) => sum + bookedCents(p.totalBooked), 0n),
        ),
        averageBookings: players.length
          ? players.reduce((sum, p) => sum + p.bookings, 0) / players.length
          : 0,
        frequentPlayers: players.filter((p) => p.recentVisits >= 4).length,
      },
    };
  }
  async export(
    venueId: string,
    userId: string,
    query: PlayersQueryDto,
  ): Promise<string> {
    const { venue, selected } = await this.read(venueId, userId, query);
    return (
      [
        'Player,Contact,Bookings,Total booked,Last visit',
        ...selected.map((p) =>
          [
            p.name,
            p.contact ?? '',
            String(p.bookings),
            p.totalBooked,
            p.lastVisit
              ? csvLocalDate(new Date(p.lastVisit), venue.timezone)
              : '',
          ]
            .map(csvCell)
            .join(','),
        ),
      ].join('\r\n') + '\r\n'
    );
  }
}
