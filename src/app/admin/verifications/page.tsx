import type { Metadata } from "next";
import { BadgeCheck, CheckCircle2, Lock, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security/auth-guards";
import { reviewVerificationAction } from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatRelativeTime } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Verification Queue — Admin",
};

export default async function AdminVerificationsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: requests } = await supabase
    .from("verification_requests")
    .select(
      `
      *,
      student:profiles!verification_requests_user_id_fkey(id, full_name, username, hostel_or_area, is_verified),
      campus:campuses(name, short_name)
    `
    )
    .order("status", { ascending: true })
    .order("submitted_at", { ascending: true })
    .limit(50);

  const pending = (requests ?? []).filter((r) => r.status === "pending");
  const reviewed = (requests ?? []).filter((r) => r.status !== "pending").slice(0, 15);

  // Generate 120-second signed preview URLs ONLY for pending items (private bucket!)
  const signedUrls = new Map<string, string>();
  await Promise.all(
    pending.map(async (item) => {
      if (!item.id_storage_path) return;
      const { data } = await supabase.storage
        .from("student-ids")
        .createSignedUrl(item.id_storage_path, 120);
      if (data?.signedUrl) {
        signedUrls.set(item.id, data.signedUrl);
      }
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Student Verification Queue ({pending.length})</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Approving or rejecting immediately deletes the student&apos;s ID image from private storage.
          </p>
        </div>
      </div>

      {pending.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-2">
            <BadgeCheck className="mx-auto h-8 w-8 text-success" />
            <p className="text-sm font-bold">Verification queue is clear!</p>
            <p className="text-xs text-muted-foreground">
              No pending Student ID submissions right now.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {pending.map((req) => {
            const student = req.student as {
              id: string;
              full_name: string;
              username: string | null;
              hostel_or_area: string;
            } | null;
            const campus = req.campus as { name: string; short_name: string } | null;
            const signedUrl = signedUrls.get(req.id);

            return (
              <Card key={req.id}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-foreground">
                        {student?.full_name ?? "Student"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        @{student?.username ?? "pending"} • {campus?.short_name ?? "UNIJOS"}
                        {student?.hostel_or_area ? ` — ${student.hostel_or_area}` : ""}
                      </p>
                    </div>
                    <Badge variant="accent">Pending</Badge>
                  </div>

                  {signedUrl ? (
                    <div className="overflow-hidden rounded-xl border border-border bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signedUrl}
                        alt="Submitted student ID (temporary signed preview)"
                        className="max-h-64 w-full object-contain bg-black/5"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                      <Lock className="h-4 w-4" />
                      ID file preview unavailable or already purged.
                    </div>
                  )}

                  <div className="space-y-2.5 border-t border-border pt-3">
                    <form action={reviewVerificationAction}>
                      <input type="hidden" name="verificationId" value={req.id} />
                      <input type="hidden" name="decision" value="approved" />
                      <Button type="submit" size="sm" className="w-full">
                        <CheckCircle2 className="h-4 w-4" />
                        Approve &amp; Delete ID Image
                      </Button>
                    </form>

                    <form action={reviewVerificationAction} className="flex gap-2">
                      <input type="hidden" name="verificationId" value={req.id} />
                      <input type="hidden" name="decision" value="rejected" />
                      <Input
                        name="rejectionReason"
                        placeholder="Rejection reason (e.g. blurry photo)"
                        className="h-9 text-xs"
                        required
                      />
                      <Button type="submit" size="sm" variant="destructive" className="shrink-0">
                        <XCircle className="h-4 w-4" />
                        Reject
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {reviewed.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Recent Decisions (ID Images Purged)
          </h3>
          <Card>
            <CardContent className="divide-y divide-border p-4">
              {reviewed.map((item) => {
                const student = item.student as { full_name: string; username: string | null } | null;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
                  >
                    <div>
                      <p className="font-bold text-foreground">
                        {student?.full_name ?? "Student"} (@{student?.username ?? "user"})
                      </p>
                      <p className="text-muted-foreground">
                        Reviewed {item.reviewed_at ? formatRelativeTime(item.reviewed_at) : "—"} •{" "}
                        {item.id_storage_path ? "Cleanup pending" : "ID photo deleted ✓"}
                      </p>
                    </div>
                    <Badge variant={item.status === "approved" ? "success" : "destructive"}>
                      {item.status}
                    </Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
