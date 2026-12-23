import { describe, expect, it } from "vitest";
import {
  reserveListingDealSchema,
  submitRatingSchema,
  verifyDealCodeSchema,
} from "@/lib/validators/deal";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Deal code & Rating Zod validators", () => {
  it("normalizes buyer @username when reserving a listing", () => {
    const res = reserveListingDealSchema.safeParse({
      listingId: VALID_UUID,
      buyerUsername: "  @Amina_UNIJOS ",
      agreedPriceNgn: "14500",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.buyerUsername).toBe("amina_unijos");
      expect(res.data.agreedPriceNgn).toBe(14500);
    }
  });

  it("enforces exact 4-digit handover codes", () => {
    expect(verifyDealCodeSchema.safeParse({ dealId: VALID_UUID, code: "0482" }).success).toBe(true);
    expect(verifyDealCodeSchema.safeParse({ dealId: VALID_UUID, code: "123" }).success).toBe(false);
    expect(verifyDealCodeSchema.safeParse({ dealId: VALID_UUID, code: "12345" }).success).toBe(false);
    expect(verifyDealCodeSchema.safeParse({ dealId: VALID_UUID, code: "12a4" }).success).toBe(false);
  });

  it("validates 1..5 star ratings and comment length", () => {
    expect(
      submitRatingSchema.safeParse({
        dealId: VALID_UUID,
        score: "5",
        comment: "Smooth handover at Naraguta!",
      }).success
    ).toBe(true);

    expect(submitRatingSchema.safeParse({ dealId: VALID_UUID, score: 0 }).success).toBe(false);
    expect(submitRatingSchema.safeParse({ dealId: VALID_UUID, score: 6 }).success).toBe(false);
  });
});
