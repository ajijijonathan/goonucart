import { z } from "zod";
import { normalizeWhatsAppNumber } from "@/lib/utils/whatsapp";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters")
  .max(24, "Username must be at most 24 characters")
  .regex(
    /^[a-z0-9_]+$/,
    "Username can only contain lowercase letters, numbers, and underscores"
  )
  .refine(
    (val) =>
      ![
        "admin",
        "moderator",
        "support",
        "goonucart",
        "help",
        "api",
        "login",
        "signup",
        "settings",
        "profile",
      ].includes(val),
    "This username is reserved"
  );

export const whatsappSchema = z
  .string()
  .trim()
  .min(10, "Enter a valid WhatsApp number (e.g. 0803 123 4567)")
  .transform((val, ctx) => {
    const normalized = normalizeWhatsAppNumber(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid Nigerian WhatsApp number (e.g. 0803 123 4567)",
      });
      return z.NEVER;
    }
    return normalized;
  });

export const signUpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(80, "Name is too long"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const onboardingSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name is too long"),
  username: usernameSchema,
  campusId: z.string().uuid("Select your campus"),
  hostelOrArea: z
    .string()
    .trim()
    .min(2, "Select or enter your hostel or area")
    .max(80, "Location is too long"),
  whatsappNumber: whatsappSchema,
  bio: z.string().trim().max(240, "Bio must be 240 characters or fewer").optional().default(""),
});

export const profileUpdateSchema = onboardingSchema;

export const accountDeleteSchema = z.object({
  confirmation: z
    .string()
    .trim()
    .refine((v) => v === "DELETE", 'Type "DELETE" to permanently delete your account'),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
