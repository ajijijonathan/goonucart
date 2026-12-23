import { describe, expect, it } from "vitest";
import {
  createOfferSchema,
  createRequestSchema,
  formatNeededBy,
  getBudgetComparison,
  parseRequestSearchParams,
} from "@/lib/validators/request";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Goonu Request & Offer Zod validators", () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  it("accepts a valid Goonu Request", () => {
    const res = createRequestSchema.safeParse({
      title: "Need Oraimo 20,000mAh Power Bank",
      description: "Looking for a genuine fast-charging power bank around Permanent Site.",
      budgetNgn: "18000",
      neededBy: futureDate,
      categoryId: VALID_UUID,
      campusId: VALID_UUID,
      hostelOrArea: "Village Hostel",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.budgetNgn).toBe(18000);
    }
  });

  it("rejects past needed-by dates and tiny budgets", () => {
    const past = createRequestSchema.safeParse({
      title: "Need textbook",
      description: "Looking for Engineering Mathematics Vol 1.",
      budgetNgn: 5000,
      neededBy: "2020-01-01",
      categoryId: VALID_UUID,
      campusId: VALID_UUID,
      hostelOrArea: "Bauchi Road",
    });
    expect(past.success).toBe(false);

    const lowBudget = createRequestSchema.safeParse({
      title: "Need textbook",
      description: "Looking for Engineering Mathematics Vol 1.",
      budgetNgn: 50,
      neededBy: futureDate,
      categoryId: VALID_UUID,
      campusId: VALID_UUID,
      hostelOrArea: "Bauchi Road",
    });
    expect(lowBudget.success).toBe(false);
  });

  it("requires an offer to link a listing OR attach a photo", () => {
    const noMedia = createOfferSchema.safeParse({
      requestId: VALID_UUID,
      priceNgn: 16500,
      message: "I have a clean one available today",
    });
    expect(noMedia.success).toBe(false);

    const withListing = createOfferSchema.safeParse({
      requestId: VALID_UUID,
      priceNgn: 16500,
      message: "I have a clean one available today",
      listingId: VALID_UUID,
    });
    expect(withListing.success).toBe(true);

    const withPhoto = createOfferSchema.safeParse({
      requestId: VALID_UUID,
      priceNgn: 17000,
      message: "Brand new sealed box available at Naraguta",
      photoUrl: "https://example.supabase.co/storage/v1/object/public/offer-images/u/a.webp",
      photoStoragePath: "u/a.webp",
    });
    expect(withPhoto.success).toBe(true);
  });

  it("computes clear budget comparison badges and parses request filters", () => {
    expect(getBudgetComparison(15000, 18000)).toEqual({
      label: "₦3,000 under budget",
      tone: "under",
    });
    expect(getBudgetComparison(18000, 18000)).toEqual({
      label: "Matches budget",
      tone: "match",
    });
    expect(getBudgetComparison(20000, 18000)).toEqual({
      label: "₦2,000 above budget",
      tone: "over",
    });

    const parsed = parseRequestSearchParams({
      q: "power bank",
      category: "gadgets",
      status: "fulfilled",
      sort: "needed_soon",
      page: "3",
    });
    expect(parsed.status).toBe("fulfilled");
    expect(parsed.sort).toBe("needed_soon");
    expect(parsed.page).toBe(3);

    expect(formatNeededBy(futureDate).urgent).toBe(false);
  });
});
