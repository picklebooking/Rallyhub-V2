import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { PrismaModule } from '../prisma/prisma.module';
import { OwnerInvitesAdminController } from './owner-invites-admin.controller';
import { OwnerInvitesPublicController } from './owner-invites-public.controller';
import { OwnerInvitesRepository } from './owner-invites.repository';
import { OwnerInvitesService } from './owner-invites.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [OwnerInvitesAdminController, OwnerInvitesPublicController],
  providers: [OwnerInvitesRepository, OwnerInvitesService],
  exports: [OwnerInvitesService],
})
export class OwnerInvitesModule {}
