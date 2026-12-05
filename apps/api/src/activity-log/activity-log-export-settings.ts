import { Injectable } from '@nestjs/common';

/** Injectable so tests can exercise truncation without thousands of rows. */
@Injectable()
export class ActivityLogExportSettings {
  get limit(): number {
    return 5000;
  }
}
