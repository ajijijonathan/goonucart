import type { Metadata } from "next";
import Link from "next/link";
import { Ban, CheckCircle2, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security/auth-guards";
import { updateUserModerationAction } from "@/actions/admin";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Users — Admin",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { user: currentAdmin, profile: adminProfile } = await requireAdmin();
  const params = await searchParams;
  const q = params.q?.trim() || "";

  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select(
      "id, username, full_name, role, is_verified, is_banned, hostel_or_area, rating_avg, rating_count, created_at, campus:campuses(short_name)"
    )
    .order("created_at", { ascending: false })
    .limit(60);

  if (q) {
    const safeQ = q.replace(/[%_,()]/g, " ");
    query = query.or(`full_name.ilike.%${safeQ}%,username.ilike.%${safeQ}%`);
  }

  const { data: users } = await query;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold">Users ({users?.length ?? 0})</h2>
          <p className="text-xs text-muted-foreground">
            Suspend accounts that violate campus safety rules or assign moderators.
          </p>
        </div>

        <form action="/admin/users" method="GET" className="flex gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search name or @username..."
              className="h-9 rounded-xl border border-input bg-card pl-9 pr-3 text-xs text-foreground"
            />
          </div>
          <Button type="submit" size="sm">
            Search
          </Button>
        </form>
      </div>

      <Card>
        <CardContent className="divide-y divide-border p-4">
          {(users ?? []).length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No users found.</p>
          ) : (
            (users ?? []).map((u) => {
              const campus = u.campus as { short_name: string } | null;
              const isSelf = u.id === currentAdmin.id;

              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={u.username ? `/s/${u.username}` : "#"}
                        className="text-sm font-bold hover:text-primary"
                      >
                        {u.full_name || "Unnamed student"}
                      </Link>
                      {u.is_verified && <VerifiedBadge size="sm" />}
                      <Badge variant="secondary" className="capitalize">
                        {u.role}
                      </Badge>
                      {u.is_banned && <Badge variant="destructive">Banned</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      @{u.username ?? "onboarding"} • {campus?.short_name ?? "UNIJOS"}
                      {u.hostel_or_area ? ` — ${u.hostel_or_area}` : ""}
                    </p>
                  </div>

                  {!isSelf && (
                    <div className="flex flex-wrap items-center gap-2">
                      {adminProfile.role === "admin" && (
                        <form action={updateUserModerationAction} className="flex items-center gap-1.5">
                          <input type="hidden" name="userId" value={u.id} />
                          <select
                            name="role"
                            defaultValue={u.role}
                            aria-label="User role"
                            className="h-8 rounded-lg border border-input bg-card px-2 text-xs text-foreground"
                          >
                            <option value="student">student</option>
                            <option value="moderator">moderator</option>
                            <option value="admin">admin</option>
                          </select>
                          <Button type="submit" size="sm" variant="outline" className="h-8">
                            Set Role
                          </Button>
                        </form>
                      )}

                      <form action={updateUserModerationAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <input
                          type="hidden"
                          name="isBanned"
                          value={u.is_banned ? "false" : "true"}
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant={u.is_banned ? "outline" : "destructive"}
                          className="h-8"
                        >
                          {u.is_banned ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Unban
                            </>
                          ) : (
                            <>
                              <Ban className="h-3.5 w-3.5" />
                              Ban
                            </>
                          )}
                        </Button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
