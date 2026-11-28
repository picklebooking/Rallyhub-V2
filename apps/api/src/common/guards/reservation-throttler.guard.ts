import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import {
  getReservationThrottlerOptions,
  type ReservationRateOperation,
} from '../../config/rate-limit.config';

type TrackedRequest = {
  ip?: string;
  session?: { user?: { id?: string } | null } | null;
};
/** Route guards run after global auth. Never register these as APP_GUARD.
 * Counters are in-memory per serverless instance, not a cross-instance quota.
 * Names share each operation budget across references/venues and legacy create.
 */
abstract class ReservationOperationThrottlerGuard extends ThrottlerGuard {
  abstract readonly operation: ReservationRateOperation;
  async onModuleInit(): Promise<void> {
    await super.onModuleInit();
    this.throttlers = getReservationThrottlerOptions(this.operation).map(
      (option) => ({
        ...option,
        getTracker: (req) => this.getTracker(req),
        generateKey: (_context, tracker, name) => `${name}:${tracker}`,
      }),
    );
  }
  getTracker(req: TrackedRequest): Promise<string> {
    return Promise.resolve(
      req.session?.user?.id ? `user:${req.session.user.id}` : `ip:${req.ip}`,
    );
  }
}
@Injectable()
export class ReservationCreateThrottlerGuard extends ReservationOperationThrottlerGuard {
  readonly operation = 'create' as const;
}
@Injectable()
export class ReservationProofUploadThrottlerGuard extends ReservationOperationThrottlerGuard {
  readonly operation = 'proofUpload' as const;
}
@Injectable()
export class ReservationProofThrottlerGuard extends ReservationOperationThrottlerGuard {
  readonly operation = 'proof' as const;
}
@Injectable()
export class ReservationMarkPaidThrottlerGuard extends ReservationOperationThrottlerGuard {
  readonly operation = 'markPaid' as const;
}
@Injectable()
export class ReservationReceiptThrottlerGuard extends ReservationOperationThrottlerGuard {
  readonly operation = 'receipt' as const;
}
@Injectable()
export class VenueQrUploadThrottlerGuard extends ReservationOperationThrottlerGuard {
  readonly operation = 'qrUpload' as const;
}
@Injectable()
export class VenueQrThrottlerGuard extends ReservationOperationThrottlerGuard {
  readonly operation = 'qr' as const;
}
@Injectable()
export class ReservationReviewThrottlerGuard extends ReservationOperationThrottlerGuard {
  readonly operation = 'review' as const;
}
