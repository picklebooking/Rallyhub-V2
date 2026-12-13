import { PlayersModule } from './players/players.module';
import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { MeModule } from './me/me.module';
import { devToolsImports } from './dev-tools/dev-tools.module';
import { ReservationsModule } from './reservations/reservations.module';
import { PublicModule } from './public/public.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TenantContextMiddleware } from './common/middleware/tenant-context.middleware';
import { VenuesModule } from './venues/venues.module';
import { CourtsModule } from './courts/courts.module';
import { createAuth } from './auth/auth';
import { getRateLimitThrottlerOptions } from './config/rate-limit.config';
import { DevAuthBypassGuard } from './auth/dev-auth-bypass.guard';
import { PrismaModule } from './prisma/prisma.module';
import { PrismaService } from './prisma/prisma.service';
import { UsersModule } from './users/users.module';
import { CourtBookModule } from './court-book/court-book.module';
import { OpenPlayModule } from './open-play/open-play.module';
import { TenantModule } from './tenant/tenant.module';
import { TenantMemberModule } from './tenant-member/tenant-member.module';
import { MailModule } from './mail/mail.module';
import { MailService } from './mail/mail.service';
import { OwnerInvitesModule } from './owner-invites/owner-invites.module';
import { ReviewsModule } from './reviews/reviews.module';
import { VenueRequestsModule } from './venue-requests/venue-requests.module';
import { VenueClosuresModule } from './venue-closures/venue-closures.module';
import { ActivityLogModule } from './activity-log/activity-log.module';
import { EquipmentModule } from './equipment/equipment.module';

const devAuthBypassEnabled = Boolean(process.env.AUTH_DEV_BYPASS_EMAIL);

if (devAuthBypassEnabled && process.env.NODE_ENV === 'production') {
  throw new Error(
    'AUTH_DEV_BYPASS_EMAIL must never be set when NODE_ENV=production.',
  );
}

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      useFactory: () => ({
        throttlers: [getRateLimitThrottlerOptions()],
      }),
    }),
    PrismaModule,
    MailModule,
    AuthModule.forRootAsync({
      imports: [PrismaModule, MailModule],
      inject: [PrismaService, MailService],
      useFactory: (prisma: PrismaService, mailService: MailService) => ({
        auth: createAuth(prisma.db, mailService),
        bodyParser: {
          rawBody: true,
        },
      }),
      disableGlobalAuthGuard: devAuthBypassEnabled,
    }),
    ...devToolsImports(),
    PlayersModule,
    MeModule,
    ReservationsModule,
    PublicModule,
    UsersModule,
    VenuesModule,
    CourtsModule,
    CourtBookModule,
    OpenPlayModule,
    TenantModule,
    TenantMemberModule,
    OwnerInvitesModule,
    VenueRequestsModule,
    ReviewsModule,
    VenueClosuresModule,
    ActivityLogModule,
    EquipmentModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    ...(devAuthBypassEnabled
      ? [{ provide: APP_GUARD, useClass: DevAuthBypassGuard }]
      : []),
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantContextMiddleware).forRoutes('*');
  }
}
