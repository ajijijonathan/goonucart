import { z } from "zod";
import { LISTING_CONDITIONS } from "@/lib/validators/listing";

export const bundleItemInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Item name must be at least 2 characters")
    .max(120, "Item name is too long"),
  individualPriceNgn: z.coerce
    .number()
    .int("Enter a whole Naira amount")
    .min(0, "Price cannot be negative")
    .max(100_000_000, "Price is too high"),
  condition: z.enum(LISTING_CONDITIONS).default("good"),
  photoUrl: z.string().url().optional().or(z.literal("")),
  photoStoragePath: z.string().max(500).optional().or(z.literal("")),
});

export const createBundleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Give your bundle a clear title (min 3 chars)")
    .max(120, "Title is too long"),
  description: z
    .string()
    .trim()
    .min(10, "Describe your bundle and pickup window (min 10 chars)")
    .max(2000, "Description is too long"),
  bundlePriceNgn: z.coerce
    .number()
    .int("Enter a whole Naira amount")
    .min(100, "Bundle price must be at least ₦100")
    .max(100_000_000, "Bundle price is too high"),
  campusId: z.string().uuid("Select your campus"),
  hostelOrArea: z
    .string()
    .trim()
    .min(2, "Enter your hostel or campus area")
    .max(80, "Location is too long"),
  moveOutDate: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)),
  items: z
    .array(bundleItemInputSchema)
    .min(2, "Add at least 2 items to create a Move-out Bundle")
    .max(12, "You can include up to 12 items in one bundle"),
});

export const reserveBundleDealSchema = z.object({
  bundleId: z.string().uuid(),
  buyerUsername: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => v.replace(/^@+/, ""))
    .pipe(
      z
        .string()
        .min(3, "Enter the buyer's goonucart username")
        .max(24)
        .regex(/^[a-z0-9_]+$/, "Enter a valid goonucart username")
    ),
  agreedPriceNgn: z.coerce.number().int().min(0).max(100_000_000),
});

export function computeBundleSavings(
  bundlePriceNgn: number,
  items: { individual_price_ngn?: number; individualPriceNgn?: number; is_sold?: boolean }[]
): {
  individualTotal: number;
  savingsNgn: number;
  savingsPercent: number;
} {
  const individualTotal = items
    .filter((i) => !i.is_sold)
    .reduce((sum, i) => sum + (i.individual_price_ngn ?? i.individualPriceNgn ?? 0), 0);

  const savingsNgn = Math.max(0, individualTotal - bundlePriceNgn);
  const savingsPercent =
    individualTotal > 0 ? Math.round((savingsNgn / individualTotal) * 100) : 0;

  return { individualTotal, savingsNgn, savingsPercent };
}
