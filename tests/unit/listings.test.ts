import { describe, expect, it } from "vitest";
import {
  buildListingWhatsAppMessage,
  createListingSchema,
  isExpiredDate,
  isExpiringSoon,
  parseListingSearchParams,
} from "@/lib/validators/listing";
import { checkProhibitedContent } from "@/lib/security/prohibited";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Listing Zod validation", () => {
  it("accepts a valid campus listing with up to 5 photos", () => {
    const parsed = createListingSchema.safeParse({
      title: "HP EliteBook 840 G5 — 8GB RAM",
      description: "Clean student laptop with original charger. Meet at Permanent Site library.",
      priceNgn: "185000",
      isNegotiable: true,
      condition: "like_new",
      categoryId: VALID_UUID,
      campusId: VALID_UUID,
      hostelOrArea: "Permanent Site (Naraguta)",
      photos: [
        {
          storagePath: "user1/img1.webp",
          publicUrl: "https://example.supabase.co/storage/v1/object/public/listing-images/user1/img1.webp",
        },
      ],
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.priceNgn).toBe(185000);
      expect(parsed.data.isNegotiable).toBe(true);
    }
  });

  it("rejects more than 5 photos and negative prices", () => {
    const sixPhotos = Array.from({ length: 6 }, (_, i) => ({
      storagePath: `user1/img${i}.webp`,
      publicUrl: `https://example.supabase.co/storage/v1/object/public/listing-images/user1/img${i}.webp`,
    }));

    const tooMany = createListingSchema.safeParse({
      title: "Textbook bundle",
      description: "Five 200L chemistry textbooks in neat condition.",
      priceNgn: 12000,
      isNegotiable: false,
      condition: "good",
      categoryId: VALID_UUID,
      campusId: VALID_UUID,
      hostelOrArea: "Village Hostel",
      photos: sixPhotos,
    });
    expect(tooMany.success).toBe(false);

    const negative = createListingSchema.safeParse({
      title: "Textbook bundle",
      description: "Five 200L chemistry textbooks in neat condition.",
      priceNgn: -500,
      isNegotiable: false,
      condition: "good",
      categoryId: VALID_UUID,
      campusId: VALID_UUID,
      hostelOrArea: "Village Hostel",
      photos: [],
    });
    expect(negative.success).toBe(false);
  });
});

describe("Listing search params & WhatsApp message helpers", () => {
  it("parses browse filters safely with defaults", () => {
    const filters = parseListingSearchParams({
      q: "  laptop ",
      category: "gadgets",
      min: "10000",
      max: "250000",
      condition: "like_new",
      verified: "1",
      negotiable: "1",
      sort: "price_asc",
      page: "2",
    });

    expect(filters.q).toBe("laptop");
    expect(filters.category).toBe("gadgets");
    expect(filters.minPrice).toBe(10000);
    expect(filters.maxPrice).toBe(250000);
    expect(filters.condition).toBe("like_new");
    expect(filters.verifiedOnly).toBe(true);
    expect(filters.negotiableOnly).toBe(true);
    expect(filters.sort).toBe("price_asc");
    expect(filters.page).toBe(2);
  });

  it("sanitizes invalid sort, condition, and page values", () => {
    const filters = parseListingSearchParams({
      condition: "invalid_cond",
      sort: "drop_table",
      page: "-5",
      min: "abc",
    });

    expect(filters.condition).toBeUndefined();
    expect(filters.sort).toBe("newest");
    expect(filters.page).toBe(1);
    expect(filters.minPrice).toBeUndefined();
  });

  it("builds a prefilled WhatsApp message containing title, Naira price, and short link", () => {
    const msg = buildListingWhatsAppMessage({
      title: "GST 101 Past Questions",
      priceNgn: 1500,
      shortUrl: "https://goonucart.ng/l/xyz9876",
    });

    expect(msg).toContain("GST 101 Past Questions");
    expect(msg).toContain("₦1,500");
    expect(msg).toContain("https://goonucart.ng/l/xyz9876");
  });

  it("detects expiring-soon and expired dates correctly", () => {
    const twoDaysFromNow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    const twentyDaysFromNow = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    expect(isExpiringSoon(twoDaysFromNow, 5)).toBe(true);
    expect(isExpiringSoon(twentyDaysFromNow, 5)).toBe(false);
    expect(isExpiredDate(yesterday)).toBe(true);
    expect(isExpiredDate(twoDaysFromNow)).toBe(false);
  });
});

describe("Campus prohibited items filter", () => {
  it("allows legitimate student listings", () => {
    expect(
      checkProhibitedContent(
        "Casio fx-991EX Scientific Calculator",
        "Used for Engineering Maths 201, clean screen, pickup at Bauchi Road."
      ).blocked
    ).toBe(false);

    expect(
      checkProhibitedContent(
        "12kg Gas Cylinder + Burner",
        "Neatly used in Village Hostel, relocating after final exams."
      ).blocked
    ).toBe(false);
  });

  it("blocks academic malpractice and fraudulent listings", () => {
    const examCheck = checkProhibitedContent(
      "Guaranteed exam expo & leaked exam papers",
      "Message for answers before test"
    );
    expect(examCheck.blocked).toBe(true);
    expect(examCheck.matchedCategory).toBe("exam_malpractice");

    const stolenCheck = checkProhibitedContent(
      "Cheap stolen phone no receipt",
      "Urgent sale today"
    );
    expect(stolenCheck.blocked).toBe(true);
    expect(stolenCheck.matchedCategory).toBe("stolen_or_fraud");
  });
});
