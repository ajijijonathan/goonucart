import { z } from "zod";

export const REQUEST_SORT_OPTIONS = [
  "newest",
  "budget_desc",
  "needed_soon",
] as const;

export type RequestSort = (typeof REQUEST_SORT_OPTIONS)[number];

export const createRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Tell sellers what you need (at least 3 characters)")
    .max(120, "Keep your title under 120 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Add details like specs, preferred brand, or condition (min 10 chars)")
    .max(2000, "Description is too long"),
  budgetNgn: z.coerce
    .number()
    .int("Enter a whole Naira amount")
    .min(100, "Budget must be at least ₦100")
    .max(100_000_000, "Budget is too high"),
  neededBy: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid needed-by date")
    .refine((val) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const target = new Date(`${val}T00:00:00`);
      return !Number.isNaN(target.getTime()) && target >= today;
    }, "Needed-by date cannot be in the past"),
  categoryId: z.string().uuid("Select a category"),
  campusId: z.string().uuid("Select a campus"),
  hostelOrArea: z
    .string()
    .trim()
    .min(2, "Enter your hostel or campus area")
    .max(80, "Location is too long"),
});

export const createOfferSchema = z
  .object({
    requestId: z.string().uuid(),
    priceNgn: z.coerce
      .number()
      .int("Enter a whole Naira amount")
      .min(0, "Price cannot be negative")
      .max(100_000_000, "Price is too high"),
    message: z
      .string()
      .trim()
      .min(5, "Write a short message describing what you have (min 5 chars)")
      .max(1000, "Message is too long"),
    listingId: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined))
      .pipe(z.string().uuid().optional()),
    photoUrl: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined))
      .pipe(z.string().url().optional()),
    photoStoragePath: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined)),
  })
  .refine((data) => Boolean(data.listingId || data.photoUrl), {
    message: "Link one of your listings or upload a photo of what you're offering",
    path: ["photoUrl"],
  });

export const acceptOfferSchema = z.object({
  requestId: z.string().uuid(),
  offerId: z.string().uuid(),
});

export const toggleCategoryFollowSchema = z.object({
  categoryId: z.string().uuid(),
  campusId: z.string().uuid(),
});

export interface RequestSearchFilters {
  q?: string;
  category?: string;
  campus?: string;
  status?: "open" | "fulfilled";
  sort?: RequestSort;
  page?: number;
  pageSize?: number;
}

export function parseRequestSearchParams(
  raw: Record<string, string | string[] | undefined>
): RequestSearchFilters {
  const str = (key: string) => {
    const val = raw[key];
    return typeof val === "string" ? val.trim() : undefined;
  };

  const sortRaw = str("sort");
  const sort = REQUEST_SORT_OPTIONS.includes(sortRaw as RequestSort)
    ? (sortRaw as RequestSort)
    : "newest";

  const statusRaw = str("status");
  const status = statusRaw === "fulfilled" ? "fulfilled" : "open";

  const pageNum = Number(str("page"));
  const page = Number.isFinite(pageNum) && pageNum >= 1 ? Math.floor(pageNum) : 1;

  return {
    q: str("q") || undefined,
    category: str("category") || undefined,
    campus: str("campus") || undefined,
    status,
    sort,
    page,
    pageSize: 16,
  };
}

export function getBudgetComparison(offerPrice: number, budgetNgn: number): {
  label: string;
  tone: "under" | "match" | "over";
} {
  const diff = offerPrice - budgetNgn;
  if (diff === 0) {
    return { label: "Matches budget", tone: "match" };
  }
  if (diff < 0) {
    return {
      label: `₦${Math.abs(diff).toLocaleString("en-NG")} under budget`,
      tone: "under",
    };
  }
  return {
    label: `₦${diff.toLocaleString("en-NG")} above budget`,
    tone: "over",
  };
}

export function getRequestDateDefaults(): {
  minDate: string;
  defaultNeededBy: string;
} {
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    minDate: now.toISOString().slice(0, 10),
    defaultNeededBy: nextWeek.toISOString().slice(0, 10),
  };
}

export function formatNeededBy(dateStr: string): {
  text: string;
  urgent: boolean;
} {
  const target = new Date(`${dateStr}T23:59:59`);
  const diffDays = Math.ceil((target.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) return { text: "Past deadline", urgent: true };
  if (diffDays === 0) return { text: "Needed today", urgent: true };
  if (diffDays === 1) return { text: "Needed tomorrow", urgent: true };
  if (diffDays <= 3) return { text: `In ${diffDays} days`, urgent: true };
  return {
    text: `By ${new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
    })}`,
    urgent: false,
  };
}
