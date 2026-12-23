import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone, Package, ShoppingBag } from "lucide-react";
import { requireUser } from "@/lib/security/auth-guards";
import { createClient } from "@/lib/supabase/server";
import { BundleForm } from "@/components/bundles/bundle-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Create Move-out Bundle",
  description: "Sell multiple hostel or room items as one discounted set on goonucart.",
};

export default async function NewBundlePage() {
  const { user, profile } = await requireUser();
  const supabase = await createClient();

  const { data: campuses } = await supabase
    .from("campuses")
    .select("id, name, short_name, areas")
    .eq("is_active", true)
    .order("name");

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-1.5">
        <Link
          href="/listings/new"
          className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <ShoppingBag className="h-4 w-4 text-primary" />
          Sell Item
        </Link>
        <Link
          href="/requests/new"
          className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <Megaphone className="h-4 w-4 text-brand-orange" />
          Post Request
        </Link>
        <span className="flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground shadow-xs">
          <Package className="h-4 w-4" />
          Bundle
        </span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Create a Move-out Bundle</CardTitle>
          <CardDescription>
            List 2–12 room items together with a discounted bundle price and per-item prices.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BundleForm
            userId={user.id}
            campuses={campuses ?? []}
            defaultCampusId={profile.campus_id ?? campuses?.[0]?.id ?? ""}
            defaultHostelOrArea={profile.hostel_or_area ?? ""}
          />
        </CardContent>
      </Card>
    </div>
  );
}
