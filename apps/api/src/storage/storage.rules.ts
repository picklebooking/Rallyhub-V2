import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

export const MAX_PROOF_BYTES = 5 * 1024 * 1024;
export const STORAGE_URL_SECONDS = 300;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const KEY_PATTERN =
  /^(?:receipts\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+|qr\/[a-zA-Z0-9_-]+|venues\/[a-zA-Z0-9_-]+\/(?:cover|logo))\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export function receiptKey(
  venueId: string,
  reservationId: string,
  ext: string,
): string {
  return `receipts/${venueId}/${reservationId}/${randomUUID()}.${ext}`;
}
export function qrKey(venueId: string, ext: string): string {
  return `qr/${venueId}/${randomUUID()}.${ext}`;
}
export function venueImageKey(
  venueId: string,
  kind: 'cover' | 'logo',
  ext: string,
): string {
  return `venues/${venueId}/${kind}/${randomUUID()}.${ext}`;
}
export function imageExtension(contentType: string): string {
  if (contentType === 'image/jpeg') return 'jpg';
  if (contentType === 'image/png') return 'png';
  if (contentType === 'image/webp') return 'webp';
  throw new BadRequestException('Only JPEG, PNG and WebP images are accepted');
}
export function validateStorageKey(key: string): void {
  if (!KEY_PATTERN.test(key))
    throw new BadRequestException('Invalid upload key');
}
/** Seed-only QR objects may be absent; reads still yield a URL for image fallback. */
export function validateDownloadKey(key: string): void {
  if (/^qr\/[a-zA-Z0-9_-]+\/dev-placeholder\.png$/.test(key)) return;
  validateStorageKey(key);
}
export function validateUpload(contentType: string, sizeBytes: number): void {
  imageExtension(contentType);
  if (
    !Number.isInteger(sizeBytes) ||
    sizeBytes <= 0 ||
    sizeBytes > MAX_PROOF_BYTES
  )
    throw new BadRequestException('Images must be between 1 byte and 5 MB');
}

export function isPublicMediaKey(key: string): boolean {
  return key.startsWith('venues/');
}
