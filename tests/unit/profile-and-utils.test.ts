import { describe, expect, it } from "vitest";
import {
  buildWhatsAppUrl,
  formatWhatsAppDisplay,
  normalizeWhatsAppNumber,
} from "@/lib/utils/whatsapp";
import { formatNaira, generateShortCode, getInitials } from "@/lib/utils/format";
import {
  accountDeleteSchema,
  onboardingSchema,
  signUpSchema,
  usernameSchema,
} from "@/lib/validators/profile";
import {
  generateFourDigitCode,
  hashDealCode,
  isValidFourDigitCode,
  verifyDealCodeHash,
} from "@/lib/security/deal-code";

describe("WhatsApp normalization & URL helpers", () => {
  it("normalizes Nigerian local formats to E.164", () => {
    expect(normalizeWhatsAppNumber("0803 123 4567")).toBe("+2348031234567");
    expect(normalizeWhatsAppNumber("0901-555-8899")).toBe("+2349015558899");
    expect(normalizeWhatsAppNumber("8031234567")).toBe("+2348031234567");
    expect(normalizeWhatsAppNumber("2348031234567")).toBe("+2348031234567");
    expect(normalizeWhatsAppNumber("+2348123456789")).toBe("+2348123456789");
  });

  it("rejects invalid phone numbers", () => {
    expect(normalizeWhatsAppNumber("")).toBeNull();
    expect(normalizeWhatsAppNumber("12345")).toBeNull();
    expect(normalizeWhatsAppNumber("0803123")).toBeNull();
    expect(normalizeWhatsAppNumber("not-a-phone")).toBeNull();
  });

  it("formats Nigerian numbers for display and builds wa.me links", () => {
    expect(formatWhatsAppDisplay("+2348031234567")).toBe("0803 123 4567");
    const url = buildWhatsAppUrl(
      "+2348031234567",
      "Hi! Is this still available? https://goonucart.ng/l/abc1234"
    );
    expect(url).toContain("https://wa.me/2348031234567?text=");
    expect(url).toContain("abc1234");
  });
});

describe("Profile & Auth Zod validators", () => {
  it("validates and lowercases usernames while blocking reserved names", () => {
    expect(usernameSchema.parse("  Chidi_UJ26 ")).toBe("chidi_uj26");
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("admin").success).toBe(false);
    expect(usernameSchema.safeParse("bad-name!").success).toBe(false);
  });

  it("validates signUpSchema", () => {
    const ok = signUpSchema.safeParse({
      fullName: "Amina Yusuf",
      email: "AMINA@UNIJOS.EDU.NG",
      password: "Password123!",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.email).toBe("amina@unijos.edu.ng");
    }

    const shortPw = signUpSchema.safeParse({
      fullName: "Amina",
      email: "amina@example.com",
      password: "123",
    });
    expect(shortPw.success).toBe(false);
  });

  it("validates onboardingSchema and transforms WhatsApp to E.164", () => {
    const res = onboardingSchema.safeParse({
      fullName: "Tunde Bello",
      username: "tunde_unijos",
      campusId: "11111111-1111-4111-8111-111111111111",
      hostelOrArea: "Village Hostel",
      whatsappNumber: "0806 999 1122",
      bio: "400L Engineering",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.whatsappNumber).toBe("+2348069991122");
    }
  });

  it("enforces exact DELETE confirmation for account deletion", () => {
    expect(accountDeleteSchema.safeParse({ confirmation: "DELETE" }).success).toBe(true);
    expect(accountDeleteSchema.safeParse({ confirmation: "delete" }).success).toBe(false);
    expect(accountDeleteSchema.safeParse({ confirmation: "" }).success).toBe(false);
  });
});

describe("Formatting & deal-code crypto utilities", () => {
  it("formats Naira cleanly", () => {
    expect(formatNaira(45000)).toBe("₦45,000");
    expect(formatNaira(0)).toBe("₦0");
    expect(getInitials("Chidi Okafor")).toBe("CO");
    expect(generateShortCode(7)).toMatch(/^[2-9a-z]{7}$/);
  });

  it("generates, hashes, and verifies 4-digit deal codes securely", () => {
    const code = generateFourDigitCode();
    expect(isValidFourDigitCode(code)).toBe(true);

    const secret = "test-secret-pepper";
    const dealId = "deal-123";
    const hash = hashDealCode(code, dealId, secret);

    expect(verifyDealCodeHash(code, dealId, hash, secret)).toBe(true);
    expect(verifyDealCodeHash("9999" === code ? "0000" : "9999", dealId, hash, secret)).toBe(
      false
    );
    expect(verifyDealCodeHash(code, "other-deal", hash, secret)).toBe(false);
    expect(verifyDealCodeHash("abcd", dealId, hash, secret)).toBe(false);
  });
});
