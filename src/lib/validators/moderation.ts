import { z } from "zod";

export const REPORT_REASONS = [
  "prohibited_item",
  "scam_fraud",
  "fake_listing",
  "harassment",
  "stolen_goods",
  "spam",
  "other",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  prohibited_item: "Prohibited / illegal item",
  scam_fraud: "Suspected scam or fraud",
  fake_listing: "Fake or misleading listing",
  harassment: "Harassment or abusive behavior",
  stolen_goods: "Suspected stolen property",
  spam: "Spam or duplicate posting",
  other: "Other safety concern",
};

export const submitVerificationSchema = z.object({
  idStoragePath: z
    .string()
    .trim()
    .min(5, "Upload a clear photo of your Student ID")
    .max(500),
});

export const reviewVerificationSchema = z.object({
  verificationId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  rejectionReason: z
    .string()
    .trim()
    .max(300, "Reason is too long")
    .optional()
    .default(""),
});

export const submitReportSchema = z.object({
  targetType: z.enum(["listing", "request", "bundle", "user"]),
  targetId: z.string().uuid(),
  reason: z.enum(REPORT_REASONS),
  details: z
    .string()
    .trim()
    .max(1000, "Details must be 1000 characters or fewer")
    .optional()
    .default(""),
});

export const resolveReportSchema = z.object({
  reportId: z.string().uuid(),
  action: z.enum(["dismiss", "hide_target", "delete_target", "ban_user"]),
  resolutionNote: z.string().trim().max(500).optional().default(""),
});

export const createCampusSchema = z.object({
  name: z.string().trim().min(3, "Campus name is required").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/, "Slug must be lowercase letters, numbers, or hyphens"),
  shortName: z.string().trim().min(2).max(20),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  areasCsv: z.string().trim().optional().default(""),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/, "Slug must be lowercase letters, numbers, or hyphens"),
  icon: z.string().trim().min(1).max(40).default("tag"),
  description: z.string().trim().max(200).optional().default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).default(10),
});

export const updateUserModerationSchema = z.object({
  userId: z.string().uuid(),
  isBanned: z.boolean().optional(),
  bannedReason: z.string().trim().max(300).optional(),
  role: z.enum(["student", "moderator", "admin"]).optional(),
});

export function parseAreasCsv(csv: string): string[] {
  return csv
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .slice(0, 30);
}
