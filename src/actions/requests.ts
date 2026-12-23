"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/security/auth-guards";
import { checkProhibitedContent } from "@/lib/security/prohibited";
import { generateShortCode } from "@/lib/utils/format";
import {
  acceptOfferSchema,
  createOfferSchema,
  createRequestSchema,
  toggleCategoryFollowSchema,
} from "@/lib/validators/request";
import type { ActionState } from "@/actions/auth";

export async function createRequestAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, profile } = await requireUser();
  const supabase = await createClient();

  const parsed = createRequestSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    budgetNgn: formData.get("budgetNgn"),
    neededBy: formData.get("neededBy"),
    categoryId: formData.get("categoryId"),
    campusId: formData.get("campusId") || profile.campus_id,
    hostelOrArea: formData.get("hostelOrArea"),
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const safety = checkProhibitedContent(parsed.data.title, parsed.data.description);
  if (safety.blocked) {
    return {
      error: safety.reason ?? "This request violates goonucart campus safety rules.",
    };
  }

  const { data: allowed, error: rlErr } = await supabase.rpc("consume_rate_limit", {
    p_action: "create_request",
    p_max_requests: 10,
    p_window_seconds: 3600,
  });

  if (!rlErr && allowed === false) {
    return {
      error: "You've posted several requests recently. Please wait a bit before posting another.",
    };
  }

  const shortCode = generateShortCode(7);

  const { data: reqRow, error: insertErr } = await supabase
    .from("requests")
    .insert({
      short_code: shortCode,
      buyer_id: user.id,
      campus_id: parsed.data.campusId,
      category_id: parsed.data.categoryId,
      title: parsed.data.title,
      description: parsed.data.description,
      budget_ngn: parsed.data.budgetNgn,
      needed_by: parsed.data.neededBy,
      hostel_or_area: parsed.data.hostelOrArea,
      status: "open",
    })
    .select("id")
    .single();

  if (insertErr || !reqRow) {
    return { error: insertErr?.message ?? "Could not post request." };
  }

  revalidatePath("/");
  revalidatePath("/requests");
  revalidatePath("/profile");

  redirect(`/requests/${reqRow.id}?created=1`);
}

export async function submitOfferAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user } = await requireUser();
  const supabase = await createClient();

  const parsed = createOfferSchema.safeParse({
    requestId: formData.get("requestId"),
    priceNgn: formData.get("priceNgn"),
    message: formData.get("message"),
    listingId: formData.get("listingId"),
    photoUrl: formData.get("photoUrl"),
    photoStoragePath: formData.get("photoStoragePath"),
  });

  if (!parsed.success) {
    return {
      error: "Please check your offer details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const safety = checkProhibitedContent(parsed.data.message);
  if (safety.blocked) {
    return {
      error: safety.reason ?? "This offer violates campus safety guidelines.",
    };
  }

  if (
    parsed.data.photoStoragePath &&
    !parsed.data.photoStoragePath.startsWith(`${user.id}/`)
  ) {
    return { error: "Invalid photo ownership." };
  }

  // If linking an existing listing, verify it belongs to this seller
  if (parsed.data.listingId) {
    const { data: ownListing } = await supabase
      .from("listings")
      .select("id")
      .eq("id", parsed.data.listingId)
      .eq("seller_id", user.id)
      .maybeSingle();

    if (!ownListing) {
      return { error: "You can only link one of your own active listings." };
    }
  }

  const { data: allowed, error: rlErr } = await supabase.rpc("consume_rate_limit", {
    p_action: "submit_offer",
    p_max_requests: 20,
    p_window_seconds: 3600,
  });

  if (!rlErr && allowed === false) {
    return { error: "Too many offers sent recently. Please try again shortly." };
  }

  const { error: insertErr } = await supabase.from("request_offers").insert({
    request_id: parsed.data.requestId,
    seller_id: user.id,
    listing_id: parsed.data.listingId ?? null,
    price_ngn: parsed.data.priceNgn,
    message: parsed.data.message,
    photo_url: parsed.data.photoUrl ?? null,
    photo_storage_path: parsed.data.photoStoragePath ?? null,
    status: "pending",
  });

  if (insertErr) {
    return { error: insertErr.message };
  }

  revalidatePath(`/requests/${parsed.data.requestId}`);
  revalidatePath("/requests");

  return { success: "Your offer has been sent to the buyer!" };
}

export async function acceptOfferAction(formData: FormData) {
  await requireUser();
  const parsed = acceptOfferSchema.safeParse({
    requestId: formData.get("requestId"),
    offerId: formData.get("offerId"),
  });
  if (!parsed.success) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_request_offer", {
    p_request_id: parsed.data.requestId,
    p_offer_id: parsed.data.offerId,
  });

  if (error) {
    console.error("acceptOfferAction error:", error.message);
  }

  revalidatePath(`/requests/${parsed.data.requestId}`);
  revalidatePath("/requests");
  revalidatePath("/profile");
}

export async function withdrawOfferAction(formData: FormData) {
  const { user } = await requireUser();
  const offerId = String(formData.get("offerId") || "");
  const requestId = String(formData.get("requestId") || "");
  if (!offerId || !requestId) return;

  const supabase = await createClient();
  await supabase
    .from("request_offers")
    .update({ status: "withdrawn" })
    .eq("id", offerId)
    .eq("seller_id", user.id)
    .eq("status", "pending");

  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/requests");
}

export async function closeRequestAction(formData: FormData) {
  const { user } = await requireUser();
  const requestId = String(formData.get("requestId") || "");
  if (!requestId) return;

  const supabase = await createClient();
  await supabase
    .from("requests")
    .update({ status: "closed" })
    .eq("id", requestId)
    .eq("buyer_id", user.id);

  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/requests");
  revalidatePath("/profile");
}

export async function toggleCategoryFollowAction(formData: FormData) {
  const { user } = await requireUser();
  const parsed = toggleCategoryFollowSchema.safeParse({
    categoryId: formData.get("categoryId"),
    campusId: formData.get("campusId"),
  });
  if (!parsed.success) return;

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("category_follows")
    .select("user_id")
    .eq("user_id", user.id)
    .eq("category_id", parsed.data.categoryId)
    .eq("campus_id", parsed.data.campusId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("category_follows")
      .delete()
      .eq("user_id", user.id)
      .eq("category_id", parsed.data.categoryId)
      .eq("campus_id", parsed.data.campusId);
  } else {
    await supabase.from("category_follows").insert({
      user_id: user.id,
      category_id: parsed.data.categoryId,
      campus_id: parsed.data.campusId,
    });
  }

  revalidatePath("/requests");
}
