"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/security/auth-guards";
import {
  cancelDealSchema,
  createOfferDealSchema,
  reserveListingDealSchema,
  submitRatingSchema,
  verifyDealCodeSchema,
} from "@/lib/validators/deal";
import type { ActionState } from "@/actions/auth";

export async function reserveListingForBuyerAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user } = await requireUser();
  const supabase = await createClient();

  const parsed = reserveListingDealSchema.safeParse({
    listingId: formData.get("listingId"),
    buyerUsername: formData.get("buyerUsername"),
    agreedPriceNgn: formData.get("agreedPriceNgn"),
  });

  if (!parsed.success) {
    return {
      error: "Please fix the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data: buyer } = await supabase
    .from("profiles")
    .select("id, username, is_banned")
    .eq("username", parsed.data.buyerUsername)
    .maybeSingle();

  if (!buyer || buyer.is_banned) {
    return {
      error: `No active student found with username @${parsed.data.buyerUsername}. Ask the buyer for their goonucart handle.`,
      fieldErrors: { buyerUsername: ["Username not found"] },
    };
  }

  if (buyer.id === user.id) {
    return { error: "You cannot reserve your own listing for yourself." };
  }

  const { data: dealId, error } = await supabase.rpc("create_deal_with_code", {
    p_buyer_id: buyer.id,
    p_listing_id: parsed.data.listingId,
    p_agreed_price_ngn: parsed.data.agreedPriceNgn,
  });

  if (error || !dealId) {
    return { error: error?.message ?? "Could not create deal code." };
  }

  revalidatePath(`/listings/${parsed.data.listingId}`);
  revalidatePath("/deals");
  revalidatePath("/profile");
  redirect(`/deals/${dealId}?created=1`);
}

export async function createRequestOfferDealAction(formData: FormData) {
  await requireUser();
  const parsed = createOfferDealSchema.safeParse({
    requestId: formData.get("requestId"),
    offerId: formData.get("offerId"),
    buyerId: formData.get("buyerId"),
    agreedPriceNgn: formData.get("agreedPriceNgn"),
  });

  if (!parsed.success) return;

  const supabase = await createClient();

  // Check if a deal already exists for this request+offer
  const { data: existing } = await supabase
    .from("deals")
    .select("id")
    .eq("request_id", parsed.data.requestId)
    .eq("offer_id", parsed.data.offerId)
    .maybeSingle();

  if (existing) {
    redirect(`/deals/${existing.id}`);
  }

  const { data: dealId, error } = await supabase.rpc("create_deal_with_code", {
    p_buyer_id: parsed.data.buyerId,
    p_request_id: parsed.data.requestId,
    p_offer_id: parsed.data.offerId,
    p_agreed_price_ngn: parsed.data.agreedPriceNgn,
  });

  if (error || !dealId) {
    console.error("createRequestOfferDealAction error:", error?.message);
    return;
  }

  revalidatePath(`/requests/${parsed.data.requestId}`);
  revalidatePath("/deals");
  redirect(`/deals/${dealId}?created=1`);
}

export async function verifyDealCodeAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireUser();
  const parsed = verifyDealCodeSchema.safeParse({
    dealId: formData.get("dealId"),
    code: formData.get("code"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.flatten().fieldErrors.code?.[0] ?? "Enter a valid 4-digit code.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("verify_deal_code", {
    p_deal_id: parsed.data.dealId,
    p_code: parsed.data.code,
  });

  if (error) {
    return { error: error.message };
  }

  const result = data as { ok?: boolean; error?: string } | null;
  if (!result?.ok) {
    revalidatePath(`/deals/${parsed.data.dealId}`);
    return { error: result?.error ?? "Incorrect code. Please try again." };
  }

  revalidatePath(`/deals/${parsed.data.dealId}`);
  revalidatePath("/deals");
  revalidatePath("/profile");
  revalidatePath("/browse");

  return { success: "Handover confirmed! Deal completed — you can now leave a rating." };
}

export async function cancelDealAction(formData: FormData) {
  await requireUser();
  const parsed = cancelDealSchema.safeParse({
    dealId: formData.get("dealId"),
  });
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase
    .from("deals")
    .update({ status: "cancelled" })
    .eq("id", parsed.data.dealId)
    .eq("status", "pending_handover");

  revalidatePath(`/deals/${parsed.data.dealId}`);
  revalidatePath("/deals");
  revalidatePath("/browse");
  revalidatePath("/profile");
}

export async function submitRatingAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user } = await requireUser();
  const parsed = submitRatingSchema.safeParse({
    dealId: formData.get("dealId"),
    score: formData.get("score"),
    comment: formData.get("comment") ?? "",
  });

  if (!parsed.success) {
    return {
      error: "Please select a star rating between 1 and 5.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data: deal } = await supabase
    .from("deals")
    .select("id, seller_id, buyer_id, status")
    .eq("id", parsed.data.dealId)
    .maybeSingle();

  if (!deal || deal.status !== "completed") {
    return { error: "Only completed deals can be rated." };
  }

  const rateeId =
    deal.buyer_id === user.id
      ? deal.seller_id
      : deal.seller_id === user.id
        ? deal.buyer_id
        : null;

  if (!rateeId) {
    return { error: "You are not a participant in this deal." };
  }

  const { error: insertErr } = await supabase.from("ratings").insert({
    deal_id: deal.id,
    rater_id: user.id,
    ratee_id: rateeId,
    score: parsed.data.score,
    comment: parsed.data.comment,
  });

  if (insertErr) {
    if (insertErr.code === "23505") {
      return { error: "You have already rated this deal." };
    }
    return { error: insertErr.message };
  }

  revalidatePath(`/deals/${deal.id}`);
  revalidatePath("/profile");
  return { success: "Thanks! Your verified rating has been published." };
}

export async function markNotificationReadAction(notificationId: string) {
  const { user } = await requireUser({ allowIncompleteOnboarding: true });
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", user.id);

  revalidatePath("/alerts");
  revalidatePath("/", "layout");
}

export async function markAllNotificationsReadAction() {
  const { user } = await requireUser({ allowIncompleteOnboarding: true });
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  revalidatePath("/alerts");
  revalidatePath("/", "layout");
}

export async function deleteNotificationAction(notificationId: string) {
  const { user } = await requireUser({ allowIncompleteOnboarding: true });
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .delete()
    .eq("id", notificationId)
    .eq("user_id", user.id);

  revalidatePath("/alerts");
  revalidatePath("/", "layout");
}
