import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Lock,
  MapPin,
  MessageCircle,
  RefreshCw,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";
import { getListingDetail } from "@/lib/queries/listings";
import {
  buildListingWhatsAppMessage,
  CONDITION_LABELS,
  isExpiredDate,
  isExpiringSoon,
  type ListingCondition,
} from "@/lib/validators/listing";
import {
  deleteListingAction,
  renewListingAction,
  updateListingStatusAction,
} from "@/actions/listings";
import { formatNaira, formatRelativeTime, getInitials } from "@/lib/utils/format";
import { buildWhatsAppUrl } from "@/lib/utils/whatsapp";
import { ListingGallery } from "@/components/listings/listing-gallery";
import { ReserveListingForm } from "@/components/deals/reserve-listing-form";
import { ShareCardButton } from "@/components/share/share-card-button";
import { SafetyTipsBox } from "@/components/safety/safety-tips-box";
import { ReportButton } from "@/components/safety/report-button";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListingDetail(id);
  if (!listing) {
    return { title: "Listing not found" };
  }
  const campus = listing.campus as { short_name: string } | null;
  return {
    title: `${listing.title} — ${formatNaira(listing.price_ngn)}`,
    description: `${listing.description.slice(0, 150)} (${campus?.short_name ?? "UNIJOS"})`,
  };
}

export default async function ListingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; updated?: string }>;
}) {
  const { id } = await params;
  const qs = await searchParams;

  const listing = await getListingDetail(id);
  if (!listing) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isOwner = user?.id === listing.seller_id;
  const seller = listing.seller as {
    id: string;
    username: string | null;
    full_name: string;
    avatar_url: string | null;
    hostel_or_area: string;
    bio: string;
    is_verified: boolean;
    rating_avg: number;
    rating_count: number;
    created_at: string;
  } | null;
  const category = listing.category as { id: string; name: string; slug: string } | null;
  const campus = listing.campus as { id: string; name: string; short_name: string; slug: string } | null;

  // Fetch WhatsApp number ONLY if the viewer is authenticated (never exposed to logged-out/crawlers)
  let whatsappHref: string | null = null;
  if (user && seller && !isOwner) {
    const { data: contact } = await supabase
      .from("profile_contacts")
      .select("whatsapp_number")
      .eq("user_id", seller.id)
      .maybeSingle();

    if (contact?.whatsapp_number) {
      const shortUrl = `${getSiteUrl()}/l/${listing.short_code}`;
      const message = buildListingWhatsAppMessage({
        title: listing.title,
        priceNgn: listing.price_ngn,
        shortUrl,
      });
      whatsappHref = buildWhatsAppUrl(contact.whatsapp_number, message);
    }
  }

  const conditionLabel =
    CONDITION_LABELS[listing.condition as ListingCondition] ?? listing.condition;
  const expired = listing.status === "expired" || isExpiredDate(listing.expires_at);
  const expiringSoon = !expired && isExpiringSoon(listing.expires_at, 7);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/browse">
            <ArrowLeft className="h-4 w-4" />
            Back to browse
          </Link>
        </Button>
        {category && (
          <Link
            href={`/browse?category=${category.slug}`}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground hover:bg-secondary/80"
          >
            <Tag className="h-3.5 w-3.5 text-primary" />
            {category.name}
          </Link>
        )}
      </div>

      {(qs.created === "1" || qs.updated === "1") && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-success/30 bg-success/10 p-4 text-sm font-medium text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            {qs.created === "1"
              ? "Your listing is live on campus!"
              : "Listing changes saved."}
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Photos + Description */}
        <div className="lg:col-span-7 space-y-5">
          <ListingGallery images={listing.images} title={listing.title} />

          <Card>
            <CardContent className="p-5 space-y-3">
              <h2 className="text-base font-extrabold">Item Description</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {listing.description}
              </p>
              <div className="flex flex-wrap gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Posted {formatRelativeTime(listing.created_at)}
                </span>
                <span>
                  Expires{" "}
                  {new Date(listing.expires_at).toLocaleDateString("en-NG", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <span className="font-mono">Ref: /l/{listing.short_code}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Price, Contact / Owner Controls, Safety, Seller */}
        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {listing.status === "active" && !expired && (
                  <Badge variant="success">Available</Badge>
                )}
                {listing.status === "reserved" && <Badge variant="accent">Reserved</Badge>}
                {listing.status === "sold" && <Badge variant="destructive">Sold</Badge>}
                {expired && <Badge variant="destructive">Expired</Badge>}
                <Badge variant="secondary">{conditionLabel}</Badge>
                {listing.is_negotiable && <Badge variant="outline">Negotiable</Badge>}
                {listing.is_demo && <Badge variant="outline">Demo Listing</Badge>}
              </div>

              <div>
                <p className="text-3xl font-extrabold text-primary tracking-tight">
                  {formatNaira(listing.price_ngn)}
                </p>
                <h1 className="mt-1.5 text-xl font-extrabold leading-snug text-foreground">
                  {listing.title}
                </h1>
              </div>

              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 text-brand-orange shrink-0" />
                <span>
                  {listing.hostel_or_area}
                  {campus ? ` • ${campus.name}` : ""}
                </span>
              </div>

              <div className="border-t border-border pt-3">
                <ShareCardButton
                  type="listing"
                  id={listing.id}
                  shortCode={listing.short_code}
                  title={listing.title}
                  shortUrl={`${getSiteUrl()}/l/${listing.short_code}`}
                />
              </div>

              {/* Contact or Owner Actions */}
              {isOwner ? (
                <div className="space-y-3 border-t border-border pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Manage your listing
                  </p>

                  {listing.status === "active" && !expired && (
                    <ReserveListingForm
                      listingId={listing.id}
                      defaultPriceNgn={listing.price_ngn}
                    />
                  )}

                  {listing.status === "reserved" && (
                    <Button variant="accent" size="sm" asChild className="w-full">
                      <Link href="/deals">Open Active Deal &amp; Enter 4-Digit Code</Link>
                    </Button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/listings/${listing.id}/edit`}>
                        <Edit3 className="h-4 w-4" />
                        Edit
                      </Link>
                    </Button>

                    {(expired || expiringSoon) && (
                      <form action={renewListingAction}>
                        <input type="hidden" name="listingId" value={listing.id} />
                        <Button type="submit" size="sm" className="w-full">
                          <RefreshCw className="h-4 w-4" />
                          Renew 30d
                        </Button>
                      </form>
                    )}

                    {listing.status !== "sold" ? (
                      <form action={updateListingStatusAction}>
                        <input type="hidden" name="listingId" value={listing.id} />
                        <input type="hidden" name="status" value="sold" />
                        <Button type="submit" variant="secondary" size="sm" className="w-full">
                          Mark as Sold
                        </Button>
                      </form>
                    ) : (
                      <form action={updateListingStatusAction}>
                        <input type="hidden" name="listingId" value={listing.id} />
                        <input type="hidden" name="status" value="active" />
                        <Button type="submit" variant="secondary" size="sm" className="w-full">
                          Relist Active
                        </Button>
                      </form>
                    )}

                    <form action={deleteListingAction}>
                      <input type="hidden" name="listingId" value={listing.id} />
                      <input type="hidden" name="redirectTo" value="/profile" />
                      <Button type="submit" variant="destructive" size="sm" className="w-full">
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    </form>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 border-t border-border pt-4">
                  {listing.status === "sold" ? (
                    <Button disabled className="w-full">
                      This item has been sold
                    </Button>
                  ) : user ? (
                    whatsappHref ? (
                      <Button
                        asChild
                        size="lg"
                        className="w-full bg-[#16a34a] text-white hover:bg-[#15803d]"
                      >
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-5 w-5" />
                          Chat on WhatsApp
                        </a>
                      </Button>
                    ) : (
                      <div className="rounded-xl border border-border bg-secondary/50 p-3 text-center text-xs text-muted-foreground">
                        This seller has not added a WhatsApp number yet.
                      </div>
                    )
                  ) : (
                    <Button asChild size="lg" className="w-full">
                      <Link href={`/login?next=/listings/${listing.id}`}>
                        <Lock className="h-4 w-4" />
                        Sign in to Chat on WhatsApp
                      </Link>
                    </Button>
                  )}

                  <SafetyTipsBox />

                  <div className="flex justify-end">
                    <ReportButton
                      targetType="listing"
                      targetId={listing.id}
                      label="Report listing"
                      isSignedIn={Boolean(user)}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Seller Card */}
          {seller && (
            <Card>
              <CardContent className="p-4">
                <Link
                  href={seller.username ? `/s/${seller.username}` : "#"}
                  className="flex items-center gap-3 group"
                >
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={seller.avatar_url ?? undefined} alt={seller.full_name} />
                    <AvatarFallback>{getInitials(seller.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-foreground truncate group-hover:text-primary">
                        {seller.full_name}
                      </p>
                      {seller.is_verified && <VerifiedBadge size="sm" />}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {seller.username ? `@${seller.username}` : "Campus student"} •{" "}
                      <span className="inline-flex items-center gap-0.5">
                        <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                        {seller.rating_count > 0
                          ? `${Number(seller.rating_avg).toFixed(1)} (${seller.rating_count})`
                          : "New seller"}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-primary shrink-0">
                    View shop →
                  </span>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
