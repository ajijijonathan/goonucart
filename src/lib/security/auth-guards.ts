import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/types/database";

export type ProfileWithCampus = Tables<"profiles"> & {
  campus: Pick<Tables<"campuses">, "id" | "name" | "short_name" | "slug" | "areas"> | null;
};

export async function getCurrentUserWithProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, profile: null, whatsappNumber: null };
  }

  const [{ data: profile }, { data: contact }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "*, campus:campuses(id, name, short_name, slug, areas)"
      )
      .eq("id", user.id)
      .single(),
    supabase
      .from("profile_contacts")
      .select("whatsapp_number")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  return {
    user,
    profile: (profile as ProfileWithCampus | null) ?? null,
    whatsappNumber: contact?.whatsapp_number ?? null,
  };
}

export async function requireUser(options?: { allowIncompleteOnboarding?: boolean }) {
  const result = await getCurrentUserWithProfile();
  if (!result.user) {
    redirect("/login");
  }
  if (result.profile?.is_banned) {
    redirect("/login?error=account_suspended");
  }
  if (!options?.allowIncompleteOnboarding && !result.profile?.onboarding_completed) {
    redirect("/onboarding");
  }
  return result as {
    user: NonNullable<typeof result.user>;
    profile: ProfileWithCampus;
    whatsappNumber: string | null;
  };
}

/**
 * Server-side admin/moderator guard. Always verifies role from Postgres `profiles`,
 * never trusting client state or JWT user_metadata.
 */
export async function requireAdmin(options?: { adminOnly?: boolean }) {
  const result = await requireUser({ allowIncompleteOnboarding: true });
  const role = result.profile?.role;

  const allowed = options?.adminOnly
    ? role === "admin"
    : role === "admin" || role === "moderator";

  if (!allowed) {
    redirect("/?error=unauthorized");
  }
  return result;
}
