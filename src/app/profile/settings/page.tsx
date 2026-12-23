import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { requireUser } from "@/lib/security/auth-guards";
import { createClient } from "@/lib/supabase/server";
import { updateProfileSettings } from "@/actions/profile";
import { ProfileForm } from "@/components/profile/profile-form";
import { DeleteAccountForm } from "@/components/profile/delete-account-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Account Settings",
};

export default async function ProfileSettingsPage() {
  const { profile, whatsappNumber } = await requireUser();
  const supabase = await createClient();

  const { data: campuses } = await supabase
    .from("campuses")
    .select("id, name, short_name, areas")
    .eq("is_active", true)
    .order("name");

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild aria-label="Back to profile">
          <Link href="/profile">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-extrabold">Profile & Privacy Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage your campus location, WhatsApp number, and NDPA 2023 data controls.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Campus Profile</CardTitle>
          <CardDescription>
            Your name, shop handle, and campus area appear on your listings and seller shop.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={updateProfileSettings}
            campuses={campuses ?? []}
            defaultValues={{
              fullName: profile.full_name ?? "",
              username: profile.username ?? "",
              campusId: profile.campus_id ?? campuses?.[0]?.id ?? "",
              hostelOrArea: profile.hostel_or_area ?? "",
              whatsappNumber: whatsappNumber ?? "",
              bio: profile.bio ?? "",
            }}
            submitLabel="Save changes"
          />
        </CardContent>
      </Card>

      <Card id="delete-account" className="border-destructive/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <ShieldAlert className="h-5 w-5" />
            Delete Account & Personal Data
          </CardTitle>
          <CardDescription>
            Under the Nigeria Data Protection Act (NDPA) 2023, you have the right to erase your personal data. Deleting your account permanently removes your profile, WhatsApp contact, listings, requests, uploaded images, and login credentials. This action cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountForm />
        </CardContent>
      </Card>
    </div>
  );
}
