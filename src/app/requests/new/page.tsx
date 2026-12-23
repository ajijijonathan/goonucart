import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone, Package, ShoppingBag } from "lucide-react";
import { requireUser } from "@/lib/security/auth-guards";
import { createClient } from "@/lib/supabase/server";
import { RequestForm } from "@/components/requests/request-form";
import { getRequestDateDefaults } from "@/lib/validators/request";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Post a Goonu Request",
  description: "Tell campus sellers what you need, your budget in ₦, and when you need it.",
};

export default async function NewRequestPage() {
  const { profile } = await requireUser();
  const supabase = await createClient();

  const [{ data: categories }, { data: campuses }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("campuses")
      .select("id, name, short_name, areas")
      .eq("is_active", true)
      .order("name"),
  ]);

  const { minDate, defaultNeededBy } = getRequestDateDefaults();

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      {/* Quick post mode switcher */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-1.5">
        <Link
          href="/listings/new"
          className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <ShoppingBag className="h-4 w-4 text-primary" />
          Sell Item
        </Link>
        <span className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-orange px-3 py-2.5 text-xs font-bold text-white shadow-xs">
          <Megaphone className="h-4 w-4" />
          Post Request
        </span>
        <Link
          href="/bundles/new"
          className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <Package className="h-4 w-4 text-primary" />
          Bundle
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Post a Goonu Request</CardTitle>
          <CardDescription>
            Say &ldquo;I need X, my budget is ₦Y, by this date&rdquo;. Sellers following this category on {profile.campus?.short_name ?? "UNIJOS"} will be alerted instantly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RequestForm
            categories={categories ?? []}
            campuses={campuses ?? []}
            defaultCampusId={profile.campus_id ?? campuses?.[0]?.id ?? ""}
            defaultHostelOrArea={profile.hostel_or_area ?? ""}
            minDate={minDate}
            defaultNeededBy={defaultNeededBy}
          />
        </CardContent>
      </Card>
    </div>
  );
}
