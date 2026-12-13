import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { PrismaModule } from '../prisma/prisma.module';
import {
  ReviewsAdminController,
  ReviewsController,
} from './reviews.controller';
import { ReviewsRepository } from './reviews.repository';
import { ReviewsService } from './reviews.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [ReviewsController, ReviewsAdminController],
  providers: [ReviewsRepository, ReviewsService],
})
export class ReviewsModule {}
