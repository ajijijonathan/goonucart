import { z } from "zod";

export const LISTING_CONDITIONS = [
  "new",
  "like_new",
  "good",
  "fair",
  "for_parts",
] as const;

export type ListingCondition = (typeof LISTING_CONDITIONS)[number];

export const CONDITION_LABELS: Record<ListingCondition, string> = {
  new: "Brand New",
  like_new: "Like New",
  good: "Good",
  fair: "Fair",
  for_parts: "For Parts / Repair",
};

export const LISTING_STATUSES = [
  "active",
  "reserved",
  "sold",
  "expired",
] as const;

export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const LISTING_SORT_OPTIONS = [
  "newest",
  "price_asc",
  "price_desc",
] as const;

export type ListingSort = (typeof LISTING_SORT_OPTIONS)[number];

export const uploadedPhotoSchema = z.object({
  storagePath: z.string().min(3).max(500),
  publicUrl: z.string().url(),
});

export const createListingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title must be 120 characters or fewer"),
  description: z
    .string()
    .trim()
    .min(10, "Add a short description (at least 10 characters)")
    .max(3000, "Description is too long"),
  priceNgn: z.coerce
    .number()
    .int("Enter a whole Naira amount")
    .min(0, "Price cannot be negative")
    .max(100_000_000, "Price is too high"),
  isNegotiable: z.boolean().default(false),
  condition: z.enum(LISTING_CONDITIONS),
  categoryId: z.string().uuid("Select a category"),
  campusId: z.string().uuid("Select a campus"),
  hostelOrArea: z
    .string()
    .trim()
    .min(2, "Enter your hostel or campus area")
    .max(80, "Location is too long"),
  photos: z
    .array(uploadedPhotoSchema)
    .max(5, "You can upload up to 5 photos")
    .default([]),
});

export const updateListingSchema = createListingSchema.extend({
  listingId: z.string().uuid(),
});

export const updateListingStatusSchema = z.object({
  listingId: z.string().uuid(),
  status: z.enum(["active", "reserved", "sold"]),
});

export const listingIdSchema = z.object({
  listingId: z.string().uuid(),
});

export interface ListingSearchFilters {
  q?: string;
  category?: string;
  campus?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: ListingCondition;
  verifiedOnly?: boolean;
  negotiableOnly?: boolean;
  sort?: ListingSort;
  page?: number;
  pageSize?: number;
}

export function parseListingSearchParams(
  raw: Record<string, string | string[] | undefined>
): ListingSearchFilters {
  const str = (key: string) => {
    const val = raw[key];
    return typeof val === "string" ? val.trim() : undefined;
  };

  const num = (key: string) => {
    const val = str(key);
    if (!val) return undefined;
    const parsed = Number(val);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : undefined;
  };

  const condRaw = str("condition");
  const condition = LISTING_CONDITIONS.includes(condRaw as ListingCondition)
    ? (condRaw as ListingCondition)
    : undefined;

  const sortRaw = str("sort");
  const sort = LISTING_SORT_OPTIONS.includes(sortRaw as ListingSort)
    ? (sortRaw as ListingSort)
    : "newest";

  const pageRaw = num("page");
  const page = pageRaw && pageRaw >= 1 ? pageRaw : 1;

  return {
    q: str("q") || undefined,
    category: str("category") || undefined,
    campus: str("campus") || undefined,
    minPrice: num("min"),
    maxPrice: num("max"),
    condition,
    verifiedOnly: str("verified") === "1" || str("verified") === "true",
    negotiableOnly: str("negotiable") === "1" || str("negotiable") === "true",
    sort,
    page,
    pageSize: 16,
  };
}

export function buildListingWhatsAppMessage(params: {
  title: string;
  priceNgn: number;
  shortUrl: string;
}): string {
  const priceText =
    params.priceNgn > 0
      ? `₦${params.priceNgn.toLocaleString("en-NG")}`
      : "Free / Contact for price";
  return `Hi! I saw your listing "${params.title}" (${priceText}) on goonucart. Is it still available?\n${params.shortUrl}`;
}

export function isExpiringSoon(expiresAt: string, withinDays = 5): boolean {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  return diffMs > 0 && diffMs <= withinDays * 24 * 60 * 60 * 1000;
}

export function isExpiredDate(expiresAt: string): boolean {
  return new Date(expiresAt).getTime() <= Date.now();
}
