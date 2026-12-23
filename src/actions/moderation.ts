"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/security/auth-guards";
import {
  submitReportSchema,
  submitVerificationSchema,
} from "@/lib/validators/moderation";
import type { ActionState } from "@/actions/auth";

export async function submitVerificationAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, profile } = await requireUser();
  const supabase = await createClient();

  if (profile.is_verified) {
    return { success: "You are already a Verified Student!" };
  }

  const parsed = submitVerificationSchema.safeParse({
    idStoragePath: formData.get("idStoragePath"),
  });

  if (!parsed.success) {
    return { error: "Please upload a photo of your Student ID card first." };
  }

  if (!parsed.data.idStoragePath.startsWith(`${user.id}/`)) {
    return { error: "Invalid file path ownership." };
  }

  // Prevent duplicate pending verification submissions
  const { data: existingPending } = await supabase
    .from("verification_requests")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .maybeSingle();

  if (existingPending) {
    return {
      error: "You already have a verification request pending review.",
    };
  }

  const { data: allowed } = await supabase.rpc("consume_rate_limit", {
    p_action: "verification_submit",
    p_max_requests: 3,
    p_window_seconds: 86400,
  });

  if (allowed === false) {
    return { error: "Too many verification attempts today. Try again tomorrow." };
  }

  if (!profile.campus_id) {
    return { error: "Please select your campus in Account Settings first." };
  }

  const { error } = await supabase.from("verification_requests").insert({
    user_id: user.id,
    campus_id: profile.campus_id,
    id_storage_path: parsed.data.idStoragePath,
    status: "pending",
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/profile/verify");
  revalidatePath("/admin/verifications");
  return {
    success:
      "Student ID submitted securely! A campus moderator will review it shortly and delete your ID image immediately afterward.",
  };
}

export async function submitReportAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user } = await requireUser({ allowIncompleteOnboarding: true });
  const supabase = await createClient();

  const parsed = submitReportSchema.safeParse({
    targetType: formData.get("targetType"),
    targetId: formData.get("targetId"),
    reason: formData.get("reason"),
    details: formData.get("details") ?? "",
  });

  if (!parsed.success) {
    return { error: "Select a valid reason for your report." };
  }

  const { data: allowed } = await supabase.rpc("consume_rate_limit", {
    p_action: "submit_report",
    p_max_requests: 10,
    p_window_seconds: 3600,
  });

  if (allowed === false) {
    return { error: "You've submitted several reports recently. Please wait a moment." };
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_type: parsed.data.targetType,
    target_id: parsed.data.targetId,
    reason: parsed.data.reason,
    details: parsed.data.details,
    status: "open",
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/reports");
  return {
    success: "Report received. Our campus moderation team will review it promptly.",
  };
}
