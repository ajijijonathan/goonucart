"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security/auth-guards";
import {
  createCampusSchema,
  createCategorySchema,
  parseAreasCsv,
  resolveReportSchema,
  reviewVerificationSchema,
  updateUserModerationSchema,
} from "@/lib/validators/moderation";
import type { ActionState } from "@/actions/auth";
import type { TablesUpdate } from "@/lib/types/database";

/**
 * Approves or rejects a student verification request AND immediately deletes
 * the Student ID image from the private `student-ids` storage bucket.
 */
export async function reviewVerificationAction(formData: FormData) {
  const { user: adminUser } = await requireAdmin();
  const parsed = reviewVerificationSchema.safeParse({
    verificationId: formData.get("verificationId"),
    decision: formData.get("decision"),
    rejectionReason: formData.get("rejectionReason") ?? "",
  });

  if (!parsed.success) return;

  const supabase = await createClient();

  const { data: reqRow } = await supabase
    .from("verification_requests")
    .select("id, user_id, id_storage_path, status")
    .eq("id", parsed.data.verificationId)
    .eq("status", "pending")
    .maybeSingle();

  if (!reqRow) return;

  // 1. Permanently delete Student ID image from private bucket immediately on review
  if (reqRow.id_storage_path) {
    const { error: rmErr } = await supabase.storage
      .from("student-ids")
      .remove([reqRow.id_storage_path]);
    if (rmErr) {
      console.error("Failed to remove student ID image:", rmErr.message);
    }
  }

  // 2. Update verification record & null out storage path
  await supabase
    .from("verification_requests")
    .update({
      status: parsed.data.decision,
      reviewer_id: adminUser.id,
      rejection_reason:
        parsed.data.decision === "rejected"
          ? parsed.data.rejectionReason || "Photo was unclear or did not match campus ID"
          : null,
      id_storage_path: null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", reqRow.id);

  // 3. Grant Verified Student badge if approved
  if (parsed.data.decision === "approved") {
    await supabase
      .from("profiles")
      .update({ is_verified: true })
      .eq("id", reqRow.user_id);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/verifications");
  revalidatePath("/profile");
  revalidatePath("/profile/verify");
}

/**
 * Resolves an open safety report: dismiss, hide target, delete target, or ban reported user.
 */
export async function resolveReportAction(formData: FormData) {
  const { user: adminUser } = await requireAdmin();
  const parsed = resolveReportSchema.safeParse({
    reportId: formData.get("reportId"),
    action: formData.get("action"),
    resolutionNote: formData.get("resolutionNote") ?? "",
  });

  if (!parsed.success) return;

  const supabase = await createClient();
  const { data: report } = await supabase
    .from("reports")
    .select("*")
    .eq("id", parsed.data.reportId)
    .maybeSingle();

  if (!report) return;

  const { action, resolutionNote } = parsed.data;

  if (action === "hide_target") {
    if (report.target_type === "listing") {
      await supabase.from("listings").update({ status: "hidden" }).eq("id", report.target_id);
    } else if (report.target_type === "request") {
      await supabase.from("requests").update({ status: "hidden" }).eq("id", report.target_id);
    } else if (report.target_type === "bundle") {
      await supabase.from("bundles").update({ status: "hidden" }).eq("id", report.target_id);
    }
  } else if (action === "delete_target") {
    if (report.target_type === "listing") {
      await supabase.from("listings").delete().eq("id", report.target_id);
    } else if (report.target_type === "request") {
      await supabase.from("requests").delete().eq("id", report.target_id);
    } else if (report.target_type === "bundle") {
      await supabase.from("bundles").delete().eq("id", report.target_id);
    }
  } else if (action === "ban_user") {
    let targetUserId: string | null = null;
    if (report.target_type === "user") {
      targetUserId = report.target_id;
    } else if (report.target_type === "listing") {
      const { data } = await supabase
        .from("listings")
        .select("seller_id")
        .eq("id", report.target_id)
        .maybeSingle();
      targetUserId = data?.seller_id ?? null;
      await supabase.from("listings").update({ status: "hidden" }).eq("id", report.target_id);
    } else if (report.target_type === "request") {
      const { data } = await supabase
        .from("requests")
        .select("buyer_id")
        .eq("id", report.target_id)
        .maybeSingle();
      targetUserId = data?.buyer_id ?? null;
      await supabase.from("requests").update({ status: "hidden" }).eq("id", report.target_id);
    } else if (report.target_type === "bundle") {
      const { data } = await supabase
        .from("bundles")
        .select("seller_id")
        .eq("id", report.target_id)
        .maybeSingle();
      targetUserId = data?.seller_id ?? null;
      await supabase.from("bundles").update({ status: "hidden" }).eq("id", report.target_id);
    }

    if (targetUserId && targetUserId !== adminUser.id) {
      await supabase
        .from("profiles")
        .update({
          is_banned: true,
          banned_reason: resolutionNote || `Suspended due to report (${report.reason})`,
        })
        .eq("id", targetUserId);
    }
  }

  await supabase
    .from("reports")
    .update({
      status: action === "dismiss" ? "dismissed" : "actioned",
      resolution_note: resolutionNote || action,
      resolved_by: adminUser.id,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", report.id);

  revalidatePath("/admin");
  revalidatePath("/admin/reports");
  revalidatePath("/browse");
  revalidatePath("/requests");
}

export async function updateUserModerationAction(formData: FormData) {
  const { user: adminUser, profile: adminProfile } = await requireAdmin();
  const isBannedRaw = formData.get("isBanned");
  const roleRaw = formData.get("role");

  const parsed = updateUserModerationSchema.safeParse({
    userId: formData.get("userId"),
    isBanned:
      isBannedRaw === "true" ? true : isBannedRaw === "false" ? false : undefined,
    bannedReason: formData.get("bannedReason") ? String(formData.get("bannedReason")) : undefined,
    role: roleRaw ? String(roleRaw) : undefined,
  });

  if (!parsed.success) return;
  if (parsed.data.userId === adminUser.id) return; // Prevent self-ban/demotion

  const supabase = await createClient();
  const patch: TablesUpdate<"profiles"> = {};

  if (typeof parsed.data.isBanned === "boolean") {
    patch.is_banned = parsed.data.isBanned;
    patch.banned_reason = parsed.data.isBanned
      ? parsed.data.bannedReason || "Suspended by campus moderation"
      : null;
  }

  // Only full admins (not moderators) may change user roles
  if (parsed.data.role && adminProfile.role === "admin") {
    patch.role = parsed.data.role;
  }

  if (Object.keys(patch).length > 0) {
    await supabase.from("profiles").update(patch).eq("id", parsed.data.userId);
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
}

export async function adminModerateListingAction(formData: FormData) {
  await requireAdmin();
  const listingId = String(formData.get("listingId") || "");
  const action = String(formData.get("action") || "");
  if (!listingId) return;

  const supabase = await createClient();
  if (action === "hide") {
    await supabase.from("listings").update({ status: "hidden" }).eq("id", listingId);
  } else if (action === "restore") {
    await supabase.from("listings").update({ status: "active" }).eq("id", listingId);
  } else if (action === "delete") {
    await supabase.from("listings").delete().eq("id", listingId);
  }

  revalidatePath("/admin/listings");
  revalidatePath("/admin");
  revalidatePath("/browse");
  revalidatePath("/");
}

export async function removeAllDemoContentAction() {
  await requireAdmin({ adminOnly: true });
  const supabase = await createClient();

  await Promise.all([
    supabase.from("listings").delete().eq("is_demo", true),
    supabase.from("requests").delete().eq("is_demo", true),
    supabase.from("bundles").delete().eq("is_demo", true),
  ]);

  revalidatePath("/admin/listings");
  revalidatePath("/admin");
  revalidatePath("/browse");
  revalidatePath("/requests");
  revalidatePath("/");
}

export async function createCampusAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin({ adminOnly: true });
  const parsed = createCampusSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    shortName: formData.get("shortName"),
    city: formData.get("city"),
    state: formData.get("state"),
    areasCsv: formData.get("areasCsv") ?? "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the campus details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("campuses").insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    short_name: parsed.data.shortName,
    city: parsed.data.city,
    state: parsed.data.state,
    areas: parseAreasCsv(parsed.data.areasCsv),
    is_active: true,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/taxonomy");
  revalidatePath("/");
  return { success: `${parsed.data.name} added! Students can now select it with zero code changes.` };
}

export async function toggleCampusActiveAction(formData: FormData) {
  await requireAdmin({ adminOnly: true });
  const campusId = String(formData.get("campusId") || "");
  const nextActive = formData.get("nextActive") === "true";
  if (!campusId) return;

  const supabase = await createClient();
  await supabase.from("campuses").update({ is_active: nextActive }).eq("id", campusId);
  revalidatePath("/admin/taxonomy");
}

export async function createCategoryAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin({ adminOnly: true });
  const parsed = createCategorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    icon: formData.get("icon") || "tag",
    description: formData.get("description") ?? "",
    sortOrder: formData.get("sortOrder") ?? 10,
  });

  if (!parsed.success) {
    return {
      error: "Please check the category fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    icon: parsed.data.icon,
    description: parsed.data.description || null,
    sort_order: parsed.data.sortOrder,
    is_active: true,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/taxonomy");
  revalidatePath("/");
  revalidatePath("/browse");
  return { success: `Category "${parsed.data.name}" created.` };
}

export async function toggleCategoryActiveAction(formData: FormData) {
  await requireAdmin({ adminOnly: true });
  const categoryId = String(formData.get("categoryId") || "");
  const nextActive = formData.get("nextActive") === "true";
  if (!categoryId) return;

  const supabase = await createClient();
  await supabase
    .from("categories")
    .update({ is_active: nextActive })
    .eq("id", categoryId);
  revalidatePath("/admin/taxonomy");
  revalidatePath("/");
}
