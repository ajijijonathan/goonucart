import type { Metadata } from "next";
import Link from "next/link";
import { Ban, CheckCircle2, EyeOff, Flag, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security/auth-guards";
import { resolveReportAction } from "@/actions/admin";
import { REPORT_REASON_LABELS, type ReportReason } from "@/lib/validators/moderation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Reports Queue — Admin",
};

function getTargetHref(type: string, id: string): string | null {
  if (type === "listing") return `/listings/${id}`;
  if (type === "request") return `/requests/${id}`;
  if (type === "bundle") return `/bundles/${id}`;
  return null;
}

export default async function AdminReportsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: reports } = await supabase
    .from("reports")
    .select(
      `
      *,
      reporter:profiles!reports_reporter_id_fkey(full_name, username)
    `
    )
    .order("status", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(60);

  const openReports = (reports ?? []).filter((r) => r.status === "open");
  const resolvedReports = (reports ?? []).filter((r) => r.status !== "open").slice(0, 20);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold">Safety Reports Queue ({openReports.length})</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Hide or delete violating listings/requests, ban bad actors, or dismiss invalid reports.
        </p>
      </div>

      {openReports.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-2">
            <Flag className="mx-auto h-8 w-8 text-success" />
            <p className="text-sm font-bold">No open safety reports</p>
            <p className="text-xs text-muted-foreground">Campus marketplace is clean.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {openReports.map((rep) => {
            const reporter = rep.reporter as { full_name: string; username: string | null } | null;
            const targetHref = getTargetHref(rep.target_type, rep.target_id);
            const reasonLabel =
              REPORT_REASON_LABELS[rep.reason as ReportReason] ?? rep.reason;

            return (
              <Card key={rep.id} className="border-destructive/25">
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="destructive">{reasonLabel}</Badge>
                      <Badge variant="secondary" className="capitalize">
                        {rep.target_type}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Reported by {reporter?.full_name ?? "Student"} •{" "}
                        {formatRelativeTime(rep.created_at)}
                      </span>
                    </div>

                    {targetHref && (
                      <Link
                        href={targetHref}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Inspect target →
                      </Link>
                    )}
                  </div>

                  {rep.details && (
                    <p className="rounded-xl bg-secondary/50 p-3 text-sm text-foreground">
                      {rep.details}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    {rep.target_type !== "user" && (
                      <>
                        <form action={resolveReportAction}>
                          <input type="hidden" name="reportId" value={rep.id} />
                          <input type="hidden" name="action" value="hide_target" />
                          <Button type="submit" size="sm" variant="outline">
                            <EyeOff className="h-3.5 w-3.5" />
                            Hide {rep.target_type}
                          </Button>
                        </form>

                        <form action={resolveReportAction}>
                          <input type="hidden" name="reportId" value={rep.id} />
                          <input type="hidden" name="action" value="delete_target" />
                          <Button type="submit" size="sm" variant="destructive">
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete {rep.target_type}
                          </Button>
                        </form>
                      </>
                    )}

                    <form action={resolveReportAction}>
                      <input type="hidden" name="reportId" value={rep.id} />
                      <input type="hidden" name="action" value="ban_user" />
                      <Button type="submit" size="sm" variant="destructive">
                        <Ban className="h-3.5 w-3.5" />
                        Ban User &amp; Hide
                      </Button>
                    </form>

                    <form action={resolveReportAction}>
                      <input type="hidden" name="reportId" value={rep.id} />
                      <input type="hidden" name="action" value="dismiss" />
                      <Button type="submit" size="sm" variant="ghost">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Dismiss
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {resolvedReports.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Recently Resolved
          </h3>
          <Card>
            <CardContent className="divide-y divide-border p-4">
              {resolvedReports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
                >
                  <div>
                    <p className="font-bold capitalize">
                      {rep.target_type} — {rep.reason.replace("_", " ")}
                    </p>
                    <p className="text-muted-foreground">
                      Action: {rep.resolution_note ?? rep.status}
                    </p>
                  </div>
                  <Badge variant={rep.status === "actioned" ? "success" : "secondary"}>
                    {rep.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
