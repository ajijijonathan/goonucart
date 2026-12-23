import type { Metadata } from "next";
import Link from "next/link";
import { Eye, EyeOff, Sparkles, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security/auth-guards";
import {
  adminModerateListingAction,
  removeAllDemoContentAction,
} from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatNaira, formatRelativeTime } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Listings Moderation — Admin",
};

export default async function AdminListingsPage() {
  const { profile } = await requireAdmin();
  const supabase = await createClient();

  const [{ data: listings }, { count: demoCount }] = await Promise.all([
    supabase
      .from("listings")
      .select(
        "id, title, price_ngn, status, is_demo, created_at, seller:profiles!listings_seller_id_fkey(full_name, username), campus:campuses(short_name)"
      )
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("is_demo", true),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold">
            Listings Moderation ({listings?.length ?? 0})
          </h2>
          <p className="text-xs text-muted-foreground">
            Hide or delete violating listings and clear pre-launch demo items in one click.
          </p>
        </div>

        {profile.role === "admin" && (demoCount ?? 0) > 0 && (
          <form action={removeAllDemoContentAction}>
            <Button type="submit" size="sm" variant="destructive">
              <Sparkles className="h-4 w-4" />
              Remove All Demo Content ({demoCount})
            </Button>
          </form>
        )}
      </div>

      <Card>
        <CardContent className="divide-y divide-border p-4">
          {(listings ?? []).length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No listings posted yet.
            </p>
          ) : (
            (listings ?? []).map((item) => {
              const seller = item.seller as { full_name: string; username: string | null } | null;
              const campus = item.campus as { short_name: string } | null;

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/listings/${item.id}`}
                        className="text-sm font-bold hover:text-primary truncate"
                      >
                        {item.title}
                      </Link>
                      <Badge
                        variant={
                          item.status === "active"
                            ? "success"
                            : item.status === "hidden"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {item.status}
                      </Badge>
                      {item.is_demo && <Badge variant="outline">Demo</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatNaira(item.price_ngn)} • by {seller?.full_name ?? "Student"} (@
                      {seller?.username ?? "user"}) • {campus?.short_name ?? "UNIJOS"} •{" "}
                      {formatRelativeTime(item.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.status !== "hidden" ? (
                      <form action={adminModerateListingAction}>
                        <input type="hidden" name="listingId" value={item.id} />
                        <input type="hidden" name="action" value="hide" />
                        <Button type="submit" size="sm" variant="outline" className="h-8">
                          <EyeOff className="h-3.5 w-3.5" />
                          Hide
                        </Button>
                      </form>
                    ) : (
                      <form action={adminModerateListingAction}>
                        <input type="hidden" name="listingId" value={item.id} />
                        <input type="hidden" name="action" value="restore" />
                        <Button type="submit" size="sm" variant="outline" className="h-8">
                          <Eye className="h-3.5 w-3.5" />
                          Restore
                        </Button>
                      </form>
                    )}

                    <form action={adminModerateListingAction}>
                      <input type="hidden" name="listingId" value={item.id} />
                      <input type="hidden" name="action" value="delete" />
                      <Button type="submit" size="sm" variant="destructive" className="h-8">
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </form>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
