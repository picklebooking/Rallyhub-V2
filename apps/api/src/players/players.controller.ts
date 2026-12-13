import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { PlayersService } from './players.service';
import { PlayersQueryDto } from './dto/players-query.dto';
@Controller({ path: 'venues/:venueId/players', version: '1' })
export class PlayersController {
  constructor(private readonly service: PlayersService) {}
  @Get('export')
  @Header('Cache-Control', 'private, no-store')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="venue-players.csv"')
  export(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Session() s: UserSession,
    @Query() query: PlayersQueryDto,
  ) {
    return this.service.export(venueId, s.user.id, query);
  }
  @Get() @Header('Cache-Control', 'private, no-store') list(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Session() s: UserSession,
    @Query() query: PlayersQueryDto,
  ) {
    return this.service.list(venueId, s.user.id, query);
  }
}
