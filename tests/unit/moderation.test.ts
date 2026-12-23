import { describe, expect, it } from "vitest";
import {
  createCampusSchema,
  createCategorySchema,
  parseAreasCsv,
  resolveReportSchema,
  reviewVerificationSchema,
  submitReportSchema,
} from "@/lib/validators/moderation";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Verification, Reports & Admin Taxonomy validators", () => {
  it("validates safety report submission & moderation actions", () => {
    expect(
      submitReportSchema.safeParse({
        targetType: "listing",
        targetId: VALID_UUID,
        reason: "prohibited_item",
        details: "Selling exam answers",
      }).success
    ).toBe(true);

    expect(
      submitReportSchema.safeParse({
        targetType: "listing",
        targetId: VALID_UUID,
        reason: "not_a_reason",
      }).success
    ).toBe(false);

    expect(
      resolveReportSchema.safeParse({
        reportId: VALID_UUID,
        action: "ban_user",
        resolutionNote: "Confirmed fraud attempt",
      }).success
    ).toBe(true);
  });

  it("validates verification review decisions", () => {
    expect(
      reviewVerificationSchema.safeParse({
        verificationId: VALID_UUID,
        decision: "approved",
      }).success
    ).toBe(true);

    expect(
      reviewVerificationSchema.safeParse({
        verificationId: VALID_UUID,
        decision: "pending",
      }).success
    ).toBe(false);
  });

  it("validates new campuses & categories for zero-code multi-campus expansion", () => {
    const campus = createCampusSchema.safeParse({
      name: "Ahmadu Bello University",
      slug: "abu-zaria",
      shortName: "ABU Zaria",
      city: "Zaria",
      state: "Kaduna",
      areasCsv: "Samaru, Kongo, Danfodio Hall,  , A",
    });
    expect(campus.success).toBe(true);
    expect(parseAreasCsv("Samaru, Kongo, Danfodio Hall,  , A")).toEqual([
      "Samaru",
      "Kongo",
      "Danfodio Hall",
    ]);

    const category = createCategorySchema.safeParse({
      name: "Sports & Fitness",
      slug: "sports-fitness",
      icon: "trophy",
      sortOrder: "9",
    });
    expect(category.success).toBe(true);
  });
});
