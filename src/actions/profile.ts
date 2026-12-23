"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  accountDeleteSchema,
  onboardingSchema,
  profileUpdateSchema,
} from "@/lib/validators/profile";
import type { ActionState } from "@/actions/auth";

export async function saveOnboardingProfile(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const parsed = onboardingSchema.safeParse({
    fullName: formData.get("fullName"),
    username: formData.get("username"),
    campusId: formData.get("campusId"),
    hostelOrArea: formData.get("hostelOrArea"),
    whatsappNumber: formData.get("whatsappNumber"),
    bio: formData.get("bio") ?? "",
  });

  if (!parsed.success) {
    return {
      error: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { fullName, username, campusId, hostelOrArea, whatsappNumber, bio } = parsed.data;

  // Check if username is already taken by another student
  const { data: existingUsername } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .neq("id", user.id)
    .maybeSingle();

  if (existingUsername) {
    return {
      error: "That username is already taken. Try adding numbers or your department.",
      fieldErrors: { username: ["Username is already taken"] },
    };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      username,
      campus_id: campusId,
      hostel_or_area: hostelOrArea,
      bio,
      onboarding_completed: true,
    })
    .eq("id", user.id);

  if (profileError) {
    return { error: profileError.message };
  }

  const { error: contactError } = await supabase.from("profile_contacts").upsert(
    {
      user_id: user.id,
      whatsapp_number: whatsappNumber,
    },
    { onConflict: "user_id" }
  );

  if (contactError) {
    return { error: contactError.message };
  }

  revalidatePath("/", "layout");
  redirect("/profile?welcome=1");
}

export async function updateProfileSettings(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const parsed = profileUpdateSchema.safeParse({
    fullName: formData.get("fullName"),
    username: formData.get("username"),
    campusId: formData.get("campusId"),
    hostelOrArea: formData.get("hostelOrArea"),
    whatsappNumber: formData.get("whatsappNumber"),
    bio: formData.get("bio") ?? "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { fullName, username, campusId, hostelOrArea, whatsappNumber, bio } = parsed.data;

  const { data: existingUsername } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .neq("id", user.id)
    .maybeSingle();

  if (existingUsername) {
    return {
      error: "That username is already in use.",
      fieldErrors: { username: ["Username is already taken"] },
    };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      username,
      campus_id: campusId,
      hostel_or_area: hostelOrArea,
      bio,
      onboarding_completed: true,
    })
    .eq("id", user.id);

  if (profileError) {
    return { error: profileError.message };
  }

  const { error: contactError } = await supabase.from("profile_contacts").upsert(
    {
      user_id: user.id,
      whatsapp_number: whatsappNumber,
    },
    { onConflict: "user_id" }
  );

  if (contactError) {
    return { error: contactError.message };
  }

  revalidatePath("/", "layout");
  revalidatePath(`/s/${username}`);
  revalidatePath("/profile");
  revalidatePath("/profile/settings");

  return { success: "Profile saved successfully." };
}

export async function deleteAccountAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = accountDeleteSchema.safeParse({
    confirmation: formData.get("confirmation"),
  });

  if (!parsed.success) {
    return {
      error: 'Type "DELETE" exactly to confirm permanent account deletion.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase.rpc("delete_own_account");
  if (error) {
    return { error: "Could not delete account: " + error.message };
  }

  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/?account_deleted=1");
}
