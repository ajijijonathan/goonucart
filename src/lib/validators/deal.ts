import { z } from "zod";

export const reserveListingDealSchema = z.object({
  listingId: z.string().uuid(),
  buyerUsername: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => v.replace(/^@+/, ""))
    .pipe(
      z
        .string()
        .min(3, "Enter the buyer's goonucart username (without @)")
        .max(24, "Username is too long")
        .regex(/^[a-z0-9_]+$/, "Enter a valid goonucart username")
    ),
  agreedPriceNgn: z.coerce
    .number()
    .int("Enter a whole Naira amount")
    .min(0, "Price cannot be negative")
    .max(100_000_000, "Price is too high"),
});

export const createOfferDealSchema = z.object({
  requestId: z.string().uuid(),
  offerId: z.string().uuid(),
  buyerId: z.string().uuid(),
  agreedPriceNgn: z.coerce.number().int().min(0).max(100_000_000),
});

export const verifyDealCodeSchema = z.object({
  dealId: z.string().uuid(),
  code: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter the exact 4-digit handover code from the buyer"),
});

export const cancelDealSchema = z.object({
  dealId: z.string().uuid(),
});

export const submitRatingSchema = z.object({
  dealId: z.string().uuid(),
  score: z.coerce
    .number()
    .int()
    .min(1, "Select between 1 and 5 stars")
    .max(5, "Select between 1 and 5 stars"),
  comment: z
    .string()
    .trim()
    .max(500, "Review must be 500 characters or fewer")
    .optional()
    .default(""),
});
