import { z } from "zod"
export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024
export const RECEIPT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const
/** Narrows a browser File type to one the upload-url endpoints accept. */
export function isReceiptImageType(
  type: string
): type is (typeof RECEIPT_IMAGE_TYPES)[number] {
  return (RECEIPT_IMAGE_TYPES as readonly string[]).includes(type)
}
export const reservationProofSchema = z
  .object({
    referenceNumber: z
      .string()
      .trim()
      .refine(
        (value) =>
          value.length === 0 || (value.length >= 4 && value.length <= 64),
        "Use 4–64 characters for the reference number."
      )
      .optional(),
    file: z
      .instanceof(File)
      .refine(
        (file) =>
          (RECEIPT_IMAGE_TYPES as readonly string[]).includes(file.type),
        "Choose a JPEG, PNG or WebP image."
      )
      .refine(
        (file) => file.size > 0 && file.size <= MAX_RECEIPT_BYTES,
        "Choose an image up to 5 MB that is not empty."
      )
      .optional(),
  })
  .refine((value) => !!value.referenceNumber || !!value.file, {
    message: "Add a receipt image or reference number.",
    path: ["referenceNumber"],
  })
export type ReservationProofValues = z.infer<typeof reservationProofSchema>
