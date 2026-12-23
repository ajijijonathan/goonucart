import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Clock, ShieldCheck, XCircle } from "lucide-react";
import { requireUser } from "@/lib/security/auth-guards";
import { createClient } from "@/lib/supabase/server";
import { VerifyIdForm } from "@/components/verification/verify-id-form";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Student Verification",
  description: "Verify your student ID on goonucart to earn your Verified Student badge.",
};

export default async function VerifyStudentPage() {
  const { user, profile } = await requireUser();
  const supabase = await createClient();

  const { data: latestRequest } = await supabase
    .from("verification_requests")
    .select("*")
    .eq("user_id", user.id)
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-xl px-4 py-6 space-y-5">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/profile">
          <ArrowLeft className="h-4 w-4" />
          Back to profile
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
            <ShieldCheck className="h-4 w-4" />
            Campus Trust
          </div>
          <CardTitle className="text-2xl">Student ID Verification</CardTitle>
          <CardDescription>
            Earn the Verified Student badge on {profile.campus?.name ?? "University of Jos"} so buyers and sellers know you&apos;re a real student on campus.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {profile.is_verified ? (
            <div className="rounded-2xl border border-success/30 bg-success/10 p-6 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-success/20 text-success">
                <BadgeCheck className="h-7 w-7" />
              </div>
              <div className="flex justify-center">
                <VerifiedBadge size="md" />
              </div>
              <p className="text-sm font-bold text-foreground">
                Your student account is verified!
              </p>
              <p className="text-xs text-muted-foreground">
                Your ID photo was permanently deleted after approval. Your badge now appears across your listings, offers, and public shop.
              </p>
            </div>
          ) : latestRequest?.status === "pending" ? (
            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-6 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <Clock className="h-6 w-6" />
              </div>
              <h2 className="text-base font-extrabold">Verification in Review</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Submitted on{" "}
                {new Date(latestRequest.submitted_at).toLocaleDateString("en-NG", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
                . You&apos;ll get a live alert as soon as a moderator reviews your ID, and your ID image will be deleted immediately after.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {latestRequest?.status === "rejected" && (
                <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive">
                  <XCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">Previous submission wasn&apos;t approved</p>
                    <p className="text-xs mt-0.5">
                      {latestRequest.rejection_reason ||
                        "Please upload a clearer photo of your valid campus Student ID."}
                    </p>
                  </div>
                </div>
              )}

              <VerifyIdForm userId={user.id} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
