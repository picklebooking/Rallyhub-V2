import { Injectable } from '@nestjs/common';
import { CommonConstants } from '../constants/common.constant';
import { PNRRepository } from './pnr.repository';

@Injectable()
export class PNRHelper {
  /**
   * Constructs the `PNRHelper` class.
   *
   * @param repository Booking and reservation reference lookups.
   */
  constructor(private readonly repository: PNRRepository) {}

  /**
   * Generates a reference ID based on the given characters.
   *
   * @returns {string}  The generated reference ID.
   */
  private generateReferenceId(): string {
    const values = new Uint32Array(CommonConstants.BOOKING_REF_ID_LENGTH);
    crypto.getRandomValues(values);

    const { CHARS, SEPARATOR } = CommonConstants;

    const generateReferenceId = Array.from(
      values,
      (value) => CHARS[value % CHARS.length],
    ).join(SEPARATOR.EMPTY_STRING);

    return `RH-${generateReferenceId}`;
  }

  /**
   * Generates a unique reference id for the booking.
   * Checks the database first for uniqueness; if found not unique, it will generate new reference id.
   *
   * @returns  {Promise<string>}    The unique reference id.
   */
  public async generateUniqueRefId(): Promise<string> {
    let referenceId: string = CommonConstants.SEPARATOR.EMPTY_STRING;
    let exists = true;

    while (exists) {
      referenceId = this.generateReferenceId();

      exists = await this.repository.referenceExists(referenceId);
    }

    return referenceId;
  }
}
