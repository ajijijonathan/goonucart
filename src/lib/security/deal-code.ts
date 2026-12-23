import { createHmac, randomInt, timingSafeEqual } from "crypto";

export const MAX_DEAL_CODE_ATTEMPTS = 5;

export function generateFourDigitCode(): string {
  return randomInt(0, 10000).toString().padStart(4, "0");
}

export function isValidFourDigitCode(code: string): boolean {
  return /^\d{4}$/.test(code.trim());
}

export function hashDealCode(code: string, dealId: string, secret: string): string {
  return createHmac("sha256", secret).update(`${dealId}:${code}`).digest("hex");
}

export function verifyDealCodeHash(
  candidate: string,
  dealId: string,
  expectedHash: string,
  secret: string
): boolean {
  if (!isValidFourDigitCode(candidate)) return false;
  const computed = Buffer.from(hashDealCode(candidate.trim(), dealId, secret), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (computed.length !== expected.length) return false;
  return timingSafeEqual(computed, expected);
}
