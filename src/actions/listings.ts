"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/security/auth-guards";
import { checkProhibitedContent } from "@/lib/security/prohibited";
import { generateShortCode } from "@/lib/utils/format";
import {
  createListingSchema,
  listingIdSchema,
  updateListingSchema,
  updateListingStatusSchema,
} from "@/lib/validators/listing";
import type { ActionState } from "@/actions/auth";

function parsePhotosJson(raw: FormDataEntryValue | null) {
  if (!raw || typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function createListingAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, profile } = await requireUser();
  const supabase = await createClient();

  const parsed = createListingSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    priceNgn: formData.get("priceNgn"),
    isNegotiable: formData.get("isNegotiable") === "on" || formData.get("isNegotiable") === "true",
    condition: formData.get("condition"),
    categoryId: formData.get("categoryId"),
    campusId: formData.get("campusId") || profile.campus_id,
    hostelOrArea: formData.get("hostelOrArea"),
    photos: parsePhotosJson(formData.get("photosJson")),
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  // Prohibited content check
  const safety = checkProhibitedContent(parsed.data.title, parsed.data.description);
  if (safety.blocked) {
    return {
      error: safety.reason ?? "This item violates goonucart campus safety rules.",
    };
  }

  // Verify every uploaded storagePath belongs to the signed-in user's own folder
  for (const photo of parsed.data.photos) {
    if (!photo.storagePath.startsWith(`${user.id}/`)) {
      return { error: "Invalid photo ownership detected. Please re-upload your photos." };
    }
  }

  // Rate limit: max 10 new listings per hour per user
  const { data: allowed, error: rlErr } = await supabase.rpc("consume_rate_limit", {
    p_action: "create_listing",
    p_max_requests: 10,
    p_window_seconds: 3600,
  });

  if (!rlErr && allowed === false) {
    return {
      error: "You've posted several listings recently. Please wait a bit before posting another.",
    };
  }

  const shortCode = generateShortCode(7);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: listing, error: insertErr } = await supabase
    .from("listings")
    .insert({
      short_code: shortCode,
      seller_id: user.id,
      campus_id: parsed.data.campusId,
      category_id: parsed.data.categoryId,
      title: parsed.data.title,
      description: parsed.data.description,
      price_ngn: parsed.data.priceNgn,
      is_negotiable: parsed.data.isNegotiable,
      condition: parsed.data.condition,
      hostel_or_area: parsed.data.hostelOrArea,
      status: "active",
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (insertErr || !listing) {
    return { error: insertErr?.message ?? "Could not create listing." };
  }

  if (parsed.data.photos.length > 0) {
    const imageRows = parsed.data.photos.map((photo, index) => ({
      listing_id: listing.id,
      storage_path: photo.storagePath,
      public_url: photo.publicUrl,
      position: index,
    }));

    const { error: imgErr } = await supabase.from("listing_images").insert(imageRows);
    if (imgErr) {
      console.error("Failed to attach listing images:", imgErr.message);
    }
  }

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/profile");
  if (profile.username) {
    revalidatePath(`/s/${profile.username}`);
  }

  redirect(`/listings/${listing.id}?created=1`);
}

export async function updateListingAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, profile } = await requireUser();
  const supabase = await createClient();

  const parsed = updateListingSchema.safeParse({
    listingId: formData.get("listingId"),
    title: formData.get("title"),
    description: formData.get("description"),
    priceNgn: formData.get("priceNgn"),
    isNegotiable: formData.get("isNegotiable") === "on" || formData.get("isNegotiable") === "true",
    condition: formData.get("condition"),
    categoryId: formData.get("categoryId"),
    campusId: formData.get("campusId") || profile.campus_id,
    hostelOrArea: formData.get("hostelOrArea"),
    photos: parsePhotosJson(formData.get("photosJson")),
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
      error: safety.reason ?? "This content violates campus safety guidelines.",
    };
  }

  for (const photo of parsed.data.photos) {
    if (!photo.storagePath.startsWith(`${user.id}/`)) {
      return { error: "Invalid photo path." };
    }
  }

  const { data: existing } = await supabase
    .from("listings")
    .select("id, seller_id")
    .eq("id", parsed.data.listingId)
    .eq("seller_id", user.id)
    .maybeSingle();

  if (!existing) {
    return { error: "Listing not found or you do not have permission to edit it." };
  }

  const { error: updateErr } = await supabase
    .from("listings")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      price_ngn: parsed.data.priceNgn,
      is_negotiable: parsed.data.isNegotiable,
      condition: parsed.data.condition,
      category_id: parsed.data.categoryId,
      campus_id: parsed.data.campusId,
      hostel_or_area: parsed.data.hostelOrArea,
    })
    .eq("id", parsed.data.listingId)
    .eq("seller_id", user.id);

  if (updateErr) {
    return { error: updateErr.message };
  }

  // Sync listing images: remove removed paths from storage & DB, replace ordered set
  const { data: oldImages } = await supabase
    .from("listing_images")
    .select("storage_path")
    .eq("listing_id", parsed.data.listingId);

  const newPaths = new Set(parsed.data.photos.map((p) => p.storagePath));
  const removedPaths = (oldImages ?? [])
    .map((img) => img.storage_path)
    .filter((p) => !newPaths.has(p));

  if (removedPaths.length > 0) {
    await supabase.storage.from("listing-images").remove(removedPaths);
  }

  await supabase.from("listing_images").delete().eq("listing_id", parsed.data.listingId);

  if (parsed.data.photos.length > 0) {
    await supabase.from("listing_images").insert(
      parsed.data.photos.map((photo, index) => ({
        listing_id: parsed.data.listingId,
        storage_path: photo.storagePath,
        public_url: photo.publicUrl,
        position: index,
      }))
    );
  }

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/profile");
  revalidatePath(`/listings/${parsed.data.listingId}`);
  if (profile.username) revalidatePath(`/s/${profile.username}`);

  redirect(`/listings/${parsed.data.listingId}?updated=1`);
}

export async function updateListingStatusAction(formData: FormData) {
  const { user, profile } = await requireUser();
  const parsed = updateListingStatusSchema.safeParse({
    listingId: formData.get("listingId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase
    .from("listings")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.listingId)
    .eq("seller_id", user.id);

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/profile");
  revalidatePath(`/listings/${parsed.data.listingId}`);
  if (profile.username) revalidatePath(`/s/${profile.username}`);
}

export async function renewListingAction(formData: FormData) {
  const { user, profile } = await requireUser();
  const parsed = listingIdSchema.safeParse({
    listingId: formData.get("listingId"),
  });
  if (!parsed.success) return;

  const supabase = await createClient();
  const nextExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  await supabase
    .from("listings")
    .update({
      status: "active",
      expires_at: nextExpiry,
      renewed_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.listingId)
    .eq("seller_id", user.id)
    .in("status", ["active", "expired"]);

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/profile");
  revalidatePath(`/listings/${parsed.data.listingId}`);
  if (profile.username) revalidatePath(`/s/${profile.username}`);
}

export async function deleteListingAction(formData: FormData) {
  const { user, profile } = await requireUser();
  const parsed = listingIdSchema.safeParse({
    listingId: formData.get("listingId"),
  });
  if (!parsed.success) return;

  const supabase = await createClient();
  const { data: images } = await supabase
    .from("listing_images")
    .select("storage_path")
    .eq("listing_id", parsed.data.listingId);

  const { error } = await supabase
    .from("listings")
    .delete()
    .eq("id", parsed.data.listingId)
    .eq("seller_id", user.id);

  if (!error && images && images.length > 0) {
    await supabase.storage
      .from("listing-images")
      .remove(images.map((i) => i.storage_path));
  }

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/profile");
  if (profile.username) revalidatePath(`/s/${profile.username}`);

  const redirectTo = String(formData.get("redirectTo") || "");
  if (redirectTo === "/profile") {
    redirect("/profile");
  }
}
