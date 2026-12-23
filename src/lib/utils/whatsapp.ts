/**
 * Normalizes Nigerian and international phone numbers to E.164 format (+234...).
 * Returns null if the input cannot be parsed as a valid phone number.
 */
export function normalizeWhatsAppNumber(raw: string): string | null {
  const stripped = raw.replace(/[\s\-().]/g, "").trim();
  if (!stripped) return null;

  // Nigerian local format: 070..., 080..., 081..., 090..., 091... (11 digits)
  if (/^0[789][01]\d{8}$/.test(stripped)) {
    return `+234${stripped.slice(1)}`;
  }

  // Nigerian 10-digit without leading zero: 8031234567
  if (/^[789][01]\d{8}$/.test(stripped)) {
    return `+234${stripped}`;
  }

  // Nigerian with 234 prefix without +: 2348031234567
  if (/^234[789][01]\d{8}$/.test(stripped)) {
    return `+${stripped}`;
  }

  // Standard E.164 (+ followed by 8 to 15 digits)
  if (/^\+[1-9]\d{7,14}$/.test(stripped)) {
    return stripped;
  }

  return null;
}

export function formatWhatsAppDisplay(e164: string): string {
  if (e164.startsWith("+234") && e164.length === 14) {
    return `0${e164.slice(4, 7)} ${e164.slice(7, 10)} ${e164.slice(10)}`;
  }
  return e164;
}

export function buildWhatsAppUrl(e164Number: string, message: string): string {
  const digits = e164Number.replace(/\D/g, "");
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${digits}?text=${encoded}`;
}
