import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Calendar, MapPin, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSellerActiveListings } from "@/lib/queries/listings";
import { ListingCard } from "@/components/listings/listing-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { ReportButton } from "@/components/safety/report-button";
import { formatRelativeTime, getInitials } from "@/lib/utils/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `@${username} — Campus Shop`,
    description: `Browse active listings and verified deal ratings for @${username} on goonucart.`,
  };
}

export default async function SellerShopPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const supabase = await createClient();

  const { data: seller } = await supabase
    .from("profiles")
    .select(
      "id, username, full_name, avatar_url, bio, hostel_or_area, is_verified, rating_avg, rating_count, created_at, campus:campuses(name, short_name)"
    )
    .eq("username", username.toLowerCase())
    .eq("is_banned", false)
    .maybeSingle();

  if (!seller) {
    notFound();
  }

  const [activeListings, { data: ratings }, { data: authData }] = await Promise.all([
    getSellerActiveListings(seller.id),
    supabase
      .from("ratings")
      .select(
        "id, score, comment, created_at, rater:profiles!ratings_rater_id_fkey(full_name, username, is_verified)"
      )
      .eq("ratee_id", seller.id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.auth.getUser(),
  ]);
  const currentUser = authData.user;

  const campus = seller.campus as { name: string; short_name: string } | null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-8">
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar className="h-20 w-20">
              <AvatarImage src={seller.avatar_url ?? undefined} alt={seller.full_name} />
              <AvatarFallback className="text-xl">
                {getInitials(seller.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold">{seller.full_name}</h1>
                {seller.is_verified && <VerifiedBadge size="md" />}
              </div>
              <p className="text-sm text-muted-foreground">@{seller.username}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                  {campus?.name ?? "University of Jos"}
                  {seller.hostel_or_area ? ` — ${seller.hostel_or_area}` : ""}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                  {seller.rating_count > 0
                    ? `${Number(seller.rating_avg).toFixed(1)} (${seller.rating_count} verified ${seller.rating_count === 1 ? "review" : "reviews"})`
                    : "New seller"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Joined{" "}
                  {new Date(seller.created_at).toLocaleDateString("en-NG", {
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
          </div>
          {seller.bio && (
            <p className="mt-4 rounded-xl bg-secondary/50 p-3.5 text-sm text-foreground">
              {seller.bio}
            </p>
          )}
          {currentUser && currentUser.id !== seller.id && (
            <div className="mt-3 flex justify-end">
              <ReportButton
                targetType="user"
                targetId={seller.id}
                label="Report seller"
                isSignedIn={true}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Listings */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">
            Active Listings ({activeListings.length})
          </h2>
        </div>

        {activeListings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <p className="text-sm font-semibold text-foreground">No active listings right now</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Check back soon for new items from @{seller.username}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
            {activeListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>

      {/* Verified Ratings */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold">
          Verified Deal Reviews ({seller.rating_count})
        </h2>

        {!ratings || ratings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
            Reviews appear here after completed 4-digit handover deals.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {ratings.map((rev) => {
              const rater = rev.rater as {
                full_name: string;
                username: string | null;
                is_verified: boolean;
              } | null;
              return (
                <Card key={rev.id}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-bold truncate">
                          {rater?.full_name ?? "Student"}
                        </span>
                        {rater?.is_verified && <VerifiedBadge size="sm" showLabel={false} />}
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-500">
                        <Star className="h-3.5 w-3.5 fill-amber-500" />
                        {rev.score}/5
                      </span>
                    </div>
                    {rev.comment && (
                      <p className="text-sm text-foreground/90">{rev.comment}</p>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      {formatRelativeTime(rev.created_at)}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
