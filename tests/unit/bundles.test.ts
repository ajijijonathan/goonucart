import { describe, expect, it } from "vitest";
import {
  computeBundleSavings,
  createBundleSchema,
} from "@/lib/validators/bundle";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Move-out Bundles validator & savings calculation", () => {
  it("validates a bundle with 2+ items and calculates savings accurately", () => {
    const res = createBundleSchema.safeParse({
      title: "Final Year Village Hostel Clearance",
      description: "Relocating after project defence. Pickup at Block C.",
      bundlePriceNgn: "40000",
      campusId: VALID_UUID,
      hostelOrArea: "Village Hostel",
      moveOutDate: "2027-02-15",
      items: [
        { title: "6kg Gas Cylinder + Burner", individualPriceNgn: "22000", condition: "good" },
        { title: "Rechargeable Standing Fan", individualPriceNgn: "28000", condition: "like_new" },
      ],
    });

    expect(res.success).toBe(true);
    if (res.success) {
      const savings = computeBundleSavings(res.data.bundlePriceNgn, res.data.items);
      expect(savings.individualTotal).toBe(50000);
      expect(savings.savingsNgn).toBe(10000);
      expect(savings.savingsPercent).toBe(20);
    }
  });

  it("rejects bundles with fewer than 2 items", () => {
    const res = createBundleSchema.safeParse({
      title: "Single item",
      description: "Should fail because bundles require 2+ items.",
      bundlePriceNgn: 15000,
      campusId: VALID_UUID,
      hostelOrArea: "Abuja Hostel",
      items: [{ title: "Electric Kettle", individualPriceNgn: 15000, condition: "good" }],
    });

    expect(res.success).toBe(false);
  });

  it("excludes sold items from remaining individual total", () => {
    const savings = computeBundleSavings(25000, [
      { individual_price_ngn: 20000, is_sold: true },
      { individual_price_ngn: 18000, is_sold: false },
      { individual_price_ngn: 12000, is_sold: false },
    ]);

    expect(savings.individualTotal).toBe(30000);
    expect(savings.savingsNgn).toBe(5000);
    expect(savings.savingsPercent).toBe(17);
  });
});
