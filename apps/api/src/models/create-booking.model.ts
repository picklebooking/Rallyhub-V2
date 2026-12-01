import type { CreateCourtBookingResponse } from '@workspace/shared';

export class CreateBookingResponse implements CreateCourtBookingResponse {
  constructor(
    public statusCode?: number,
    public message?: string,
    public bookingReferenceID?: string,
    public route?: string,
    public error?: unknown,
    public bookingId?: string,
    public openPlayJoinToken?: string,
  ) {}
}
