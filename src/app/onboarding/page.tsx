import type { Metadata } from "next";
import { requireUser } from "@/lib/security/auth-guards";
import { createClient } from "@/lib/supabase/server";
import { saveOnboardingProfile } from "@/actions/profile";
import { ProfileForm } from "@/components/profile/profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Finish setting up your profile",
};

export default async function OnboardingPage() {
  const { profile, whatsappNumber } = await requireUser({
    allowIncompleteOnboarding: true,
  });

  const supabase = await createClient();
  const { data: campuses } = await supabase
    .from("campuses")
    .select("id, name, short_name, areas")
    .eq("is_active", true)
    .order("name");

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <Card>
        <CardHeader>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
            Step 1 of 1 — Almost ready
          </span>
          <CardTitle className="text-2xl">Complete your campus profile</CardTitle>
          <CardDescription>
            Tell fellow students where on campus you trade and your WhatsApp contact for smooth handovers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={saveOnboardingProfile}
            campuses={campuses ?? []}
            defaultValues={{
              fullName: profile.full_name ?? "",
              username: profile.username ?? "",
              campusId: profile.campus_id ?? campuses?.[0]?.id ?? "",
              hostelOrArea: profile.hostel_or_area ?? "",
              whatsappNumber: whatsappNumber ?? "",
              bio: profile.bio ?? "",
            }}
            submitLabel="Finish & start trading"
          />
        </CardContent>
      </Card>
    </div>
  );
}
