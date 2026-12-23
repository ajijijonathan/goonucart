import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone, Package, ShoppingBag } from "lucide-react";
import { requireUser } from "@/lib/security/auth-guards";
import { createClient } from "@/lib/supabase/server";
import { createListingAction } from "@/actions/listings";
import { ListingForm } from "@/components/listings/listing-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Sell an Item",
  description: "Post a campus listing on goonucart in under 60 seconds.",
};

export default async function NewListingPage() {
  const { user, profile } = await requireUser();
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

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      {/* Quick post mode switcher */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-1.5">
        <span className="flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground shadow-xs">
          <ShoppingBag className="h-4 w-4" />
          Sell Item
        </span>
        <Link
          href="/requests/new"
          className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <Megaphone className="h-4 w-4 text-brand-orange" />
          Post Request
        </Link>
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
          <CardTitle className="text-2xl">Post an item for sale</CardTitle>
          <CardDescription>
            Snap up to 5 photos, set your ₦ price, and reach students on {profile.campus?.short_name ?? "UNIJOS"} in under a minute.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ListingForm
            action={createListingAction}
            userId={user.id}
            categories={categories ?? []}
            campuses={campuses ?? []}
            defaultValues={{
              title: "",
              description: "",
              priceNgn: "",
              isNegotiable: true,
              condition: "good",
              categoryId: categories?.[0]?.id ?? "",
              campusId: profile.campus_id ?? campuses?.[0]?.id ?? "",
              hostelOrArea: profile.hostel_or_area ?? "",
              photos: [],
            }}
            submitLabel="Publish Listing"
          />
        </CardContent>
      </Card>
    </div>
  );
}
