import { Injectable } from '@nestjs/common';

/** Injectable to exercise truncation boundaries without thousands of fixtures. */
@Injectable()
export class ReservationExportSettings {
  get limit(): number {
    return 5000;
  }
}
