"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/security/auth-guards";
import { checkProhibitedContent } from "@/lib/security/prohibited";
import { generateShortCode } from "@/lib/utils/format";
import {
  createBundleSchema,
  reserveBundleDealSchema,
} from "@/lib/validators/bundle";
import type { ActionState } from "@/actions/auth";

function parseItemsJson(raw: FormDataEntryValue | null) {
  if (!raw || typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function createBundleAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, profile } = await requireUser();
  const supabase = await createClient();

  const parsed = createBundleSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    bundlePriceNgn: formData.get("bundlePriceNgn"),
    campusId: formData.get("campusId") || profile.campus_id,
    hostelOrArea: formData.get("hostelOrArea"),
    moveOutDate: formData.get("moveOutDate") ?? "",
    items: parseItemsJson(formData.get("itemsJson")),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.flatten().fieldErrors.items?.[0] ||
        "Please fix the highlighted bundle fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const allText = [
    parsed.data.title,
    parsed.data.description,
    ...parsed.data.items.map((i) => i.title),
  ];
  const safety = checkProhibitedContent(...allText);
  if (safety.blocked) {
    return {
      error: safety.reason ?? "One or more items violate campus safety guidelines.",
    };
  }

  for (const item of parsed.data.items) {
    if (item.photoStoragePath && !item.photoStoragePath.startsWith(`${user.id}/`)) {
      return { error: "Invalid photo ownership detected." };
    }
  }

  const { data: allowed } = await supabase.rpc("consume_rate_limit", {
    p_action: "create_bundle",
    p_max_requests: 5,
    p_window_seconds: 3600,
  });

  if (allowed === false) {
    return { error: "Too many bundles created recently. Please try again later." };
  }

  const shortCode = generateShortCode(7);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: bundle, error: insertErr } = await supabase
    .from("bundles")
    .insert({
      short_code: shortCode,
      seller_id: user.id,
      campus_id: parsed.data.campusId,
      title: parsed.data.title,
      description: parsed.data.description,
      bundle_price_ngn: parsed.data.bundlePriceNgn,
      hostel_or_area: parsed.data.hostelOrArea,
      move_out_date: parsed.data.moveOutDate,
      status: "active",
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (insertErr || !bundle) {
    return { error: insertErr?.message ?? "Could not create bundle." };
  }

  const itemRows = parsed.data.items.map((item, idx) => ({
    bundle_id: bundle.id,
    title: item.title,
    individual_price_ngn: item.individualPriceNgn,
    condition: item.condition,
    photo_url: item.photoUrl || null,
    photo_storage_path: item.photoStoragePath || null,
    position: idx,
  }));

  const { error: itemsErr } = await supabase.from("bundle_items").insert(itemRows);
  if (itemsErr) {
    return { error: itemsErr.message };
  }

  revalidatePath("/bundles");
  revalidatePath("/");
  redirect(`/bundles/${bundle.id}?created=1`);
}

export async function toggleBundleItemSoldAction(formData: FormData) {
  await requireUser();
  const bundleId = String(formData.get("bundleId") || "");
  const itemId = String(formData.get("itemId") || "");
  const nextSold = formData.get("nextSold") === "true";
  if (!bundleId || !itemId) return;

  const supabase = await createClient();
  // RLS ensures only the bundle owner can update bundle_items
  await supabase
    .from("bundle_items")
    .update({ is_sold: nextSold })
    .eq("id", itemId)
    .eq("bundle_id", bundleId);

  revalidatePath(`/bundles/${bundleId}`);
  revalidatePath("/bundles");
}

export async function updateBundleStatusAction(formData: FormData) {
  const { user } = await requireUser();
  const bundleId = String(formData.get("bundleId") || "");
  const status = String(formData.get("status") || "");
  if (!bundleId || !["active", "sold"].includes(status)) return;

  const supabase = await createClient();
  await supabase
    .from("bundles")
    .update({ status })
    .eq("id", bundleId)
    .eq("seller_id", user.id);

  revalidatePath(`/bundles/${bundleId}`);
  revalidatePath("/bundles");
}

export async function reserveBundleForBuyerAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user } = await requireUser();
  const supabase = await createClient();

  const parsed = reserveBundleDealSchema.safeParse({
    bundleId: formData.get("bundleId"),
    buyerUsername: formData.get("buyerUsername"),
    agreedPriceNgn: formData.get("agreedPriceNgn"),
  });

  if (!parsed.success) {
    return { error: "Enter a valid buyer username and agreed Naira price." };
  }

  const { data: buyer } = await supabase
    .from("profiles")
    .select("id, is_banned")
    .eq("username", parsed.data.buyerUsername)
    .maybeSingle();

  if (!buyer || buyer.is_banned) {
    return { error: `No active user found for @${parsed.data.buyerUsername}.` };
  }
  if (buyer.id === user.id) {
    return { error: "Cannot reserve your own bundle for yourself." };
  }

  const { data: dealId, error } = await supabase.rpc("create_deal_with_code", {
    p_buyer_id: buyer.id,
    p_bundle_id: parsed.data.bundleId,
    p_agreed_price_ngn: parsed.data.agreedPriceNgn,
  });

  if (error || !dealId) {
    return { error: error?.message ?? "Could not create bundle deal." };
  }

  revalidatePath(`/bundles/${parsed.data.bundleId}`);
  revalidatePath("/deals");
  redirect(`/deals/${dealId}?created=1`);
}

export async function deleteBundleAction(formData: FormData) {
  const { user } = await requireUser();
  const bundleId = String(formData.get("bundleId") || "");
  if (!bundleId) return;

  const supabase = await createClient();
  await supabase.from("bundles").delete().eq("id", bundleId).eq("seller_id", user.id);

  revalidatePath("/bundles");
  redirect("/bundles");
}
