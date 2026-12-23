import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/security/auth-guards";
import { createClient } from "@/lib/supabase/server";
import { getListingDetail } from "@/lib/queries/listings";
import { updateListingAction } from "@/actions/listings";
import { ListingForm } from "@/components/listings/listing-form";
import type { ListingCondition } from "@/lib/validators/listing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Edit Listing",
};

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireUser();
  const listing = await getListingDetail(id);

  if (!listing) {
    notFound();
  }
  if (listing.seller_id !== user.id) {
    redirect(`/listings/${id}`);
  }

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
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={`/listings/${listing.id}`}>
          <ArrowLeft className="h-4 w-4" />
          Back to listing
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Edit listing</CardTitle>
          <CardDescription>
            Update your price, photos, or pickup details anytime.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ListingForm
            action={updateListingAction}
            userId={user.id}
            categories={categories ?? []}
            campuses={campuses ?? []}
            defaultValues={{
              listingId: listing.id,
              title: listing.title,
              description: listing.description,
              priceNgn: String(listing.price_ngn),
              isNegotiable: listing.is_negotiable,
              condition: listing.condition as ListingCondition,
              categoryId: listing.category_id,
              campusId: listing.campus_id,
              hostelOrArea: listing.hostel_or_area,
              photos: listing.images.map((img) => ({
                storagePath: img.storage_path,
                publicUrl: img.public_url,
              })),
            }}
            submitLabel="Save Changes"
          />
        </CardContent>
      </Card>
    </div>
  );
}
