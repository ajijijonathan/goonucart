import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Lock,
  MapPin,
  MessageCircle,
  Star,
  Tag,
  Trophy,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";
import { getOffersForRequest, getRequestDetail } from "@/lib/queries/requests";
import { acceptOfferAction, closeRequestAction, withdrawOfferAction } from "@/actions/requests";
import { createRequestOfferDealAction } from "@/actions/deals";
import { formatNeededBy, getBudgetComparison } from "@/lib/validators/request";
import { formatNaira, formatRelativeTime, getInitials } from "@/lib/utils/format";
import { buildWhatsAppUrl } from "@/lib/utils/whatsapp";
import { OfferForm } from "@/components/requests/offer-form";
import { ShareCardButton } from "@/components/share/share-card-button";
import { SafetyTipsBox } from "@/components/safety/safety-tips-box";
import { ReportButton } from "@/components/safety/report-button";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const req = await getRequestDetail(id);
  if (!req) return { title: "Request not found" };
  return {
    title: `Wanted: ${req.title} (Budget ${formatNaira(req.budget_ngn)})`,
    description: req.description.slice(0, 155),
  };
}

export default async function RequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const qs = await searchParams;

  const request = await getRequestDetail(id);
  if (!request) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isBuyer = user?.id === request.buyer_id;
  const buyer = request.buyer as {
    id: string;
    username: string | null;
    full_name: string;
    avatar_url: string | null;
    hostel_or_area: string;
    is_verified: boolean;
    rating_avg: number;
    rating_count: number;
  } | null;
  const category = request.category as { id: string; name: string; slug: string } | null;
  const campus = request.campus as { id: string; name: string; short_name: string; slug: string } | null;

  // Offers are RLS-protected: buyer sees all offers; seller sees only their own offer(s)
  const offers = user ? await getOffersForRequest(request.id) : [];

  // Fetch WhatsApp numbers ONLY for signed-in buyer (for each offering seller) or winning seller (for buyer)
  const sellerWhatsAppMap = new Map<string, string>();
  let buyerWhatsApp: string | null = null;

  if (user && isBuyer && offers.length > 0) {
    const sellerIds = Array.from(new Set(offers.map((o) => o.seller_id)));
    const { data: contacts } = await supabase
      .from("profile_contacts")
      .select("user_id, whatsapp_number")
      .in("user_id", sellerIds);

    for (const c of contacts ?? []) {
      sellerWhatsAppMap.set(c.user_id, c.whatsapp_number);
    }
  } else if (user && !isBuyer) {
    const myAcceptedOffer = offers.find(
      (o) => o.seller_id === user.id && o.status === "accepted"
    );
    if (myAcceptedOffer && buyer) {
      const { data: contact } = await supabase
        .from("profile_contacts")
        .select("whatsapp_number")
        .eq("user_id", buyer.id)
        .maybeSingle();
      buyerWhatsApp = contact?.whatsapp_number ?? null;
    }
  }

  // Seller's own active listings (for linking an existing listing in OfferForm)
  let myActiveListings: { id: string; title: string; price_ngn: number }[] = [];
  if (user && !isBuyer && request.status === "open") {
    const { data: ownListings } = await supabase
      .from("listings")
      .select("id, title, price_ngn")
      .eq("seller_id", user.id)
      .eq("status", "active")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(30);
    myActiveListings = ownListings ?? [];
  }

  const deadline = formatNeededBy(request.needed_by);
  const shortUrl = `${getSiteUrl()}/r/${request.short_code}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/requests">
            <ArrowLeft className="h-4 w-4" />
            All Goonu Requests
          </Link>
        </Button>
        {category && (
          <Link
            href={`/requests?category=${category.slug}`}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground"
          >
            <Tag className="h-3.5 w-3.5 text-primary" />
            {category.name}
          </Link>
        )}
      </div>

      {qs.created === "1" && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-success/30 bg-success/10 p-4 text-sm font-medium text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Your Goonu Request is live! Sellers following {category?.name ?? "this category"} on{" "}
            {campus?.short_name ?? "UNIJOS"} have been alerted.
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Request Brief + Offers List */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {request.status === "open" && <Badge variant="accent">Open Request</Badge>}
                {request.status === "fulfilled" && <Badge variant="success">Fulfilled</Badge>}
                {request.status === "closed" && <Badge variant="secondary">Closed</Badge>}
                {request.status === "expired" && <Badge variant="destructive">Expired</Badge>}
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                    deadline.urgent ? "text-brand-orange" : "text-muted-foreground"
                  }`}
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  {deadline.text}
                </span>
              </div>

              <div>
                <h1 className="text-2xl font-extrabold tracking-tight leading-snug">
                  {request.title}
                </h1>
                <div className="mt-2 inline-flex items-baseline gap-2 rounded-xl bg-primary/8 px-3.5 py-2">
                  <span className="text-xs font-semibold uppercase text-muted-foreground">
                    Budget:
                  </span>
                  <span className="text-2xl font-extrabold text-primary">
                    {formatNaira(request.budget_ngn)}
                  </span>
                </div>
              </div>

              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {request.description}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                  {request.hostel_or_area}
                  {campus ? ` • ${campus.name}` : ""}
                </span>
                <span>
                  Posted {formatRelativeTime(request.created_at)} • {request.offer_count}{" "}
                  {request.offer_count === 1 ? "offer" : "offers"}
                </span>
              </div>

              <div className="border-t border-border pt-3">
                <ShareCardButton
                  type="request"
                  id={request.id}
                  shortCode={request.short_code}
                  title={request.title}
                  shortUrl={shortUrl}
                />
              </div>

              {isBuyer && request.status === "open" && (
                <div className="border-t border-border pt-3 flex justify-end">
                  <form action={closeRequestAction}>
                    <input type="hidden" name="requestId" value={request.id} />
                    <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground">
                      <XCircle className="h-4 w-4" />
                      Close Request
                    </Button>
                  </form>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Offers Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                {isBuyer
                  ? `Compare Seller Offers (${offers.length})`
                  : offers.length > 0
                    ? `Your Submitted Offers (${offers.length})`
                    : `Seller Offers (${request.offer_count})`}
              </h2>
              {isBuyer && offers.length > 1 && (
                <span className="text-xs text-muted-foreground">Sorted lowest price first</span>
              )}
            </div>

            {!user ? (
              <Card>
                <CardContent className="p-6 text-center space-y-3">
                  <p className="text-sm font-semibold">
                    {request.offer_count > 0
                      ? `${request.offer_count} campus ${request.offer_count === 1 ? "seller has" : "sellers have"} sent an offer.`
                      : "Have what this student is looking for?"}
                  </p>
                  <Button asChild size="sm">
                    <Link href={`/login?next=/requests/${request.id}`}>
                      <Lock className="h-4 w-4" />
                      Sign in to send an offer
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : offers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
                <p className="text-sm font-semibold text-foreground">
                  {isBuyer ? "No offers yet" : "You haven't sent an offer yet"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {isBuyer
                    ? "Sellers following this category have been notified. Check back shortly!"
                    : "Use the form to pitch your item with a linked listing or a fresh photo."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {offers.map((offer) => {
                  const comparison = getBudgetComparison(offer.price_ngn, request.budget_ngn);
                  const previewImage =
                    offer.photo_url ||
                    offer.listing?.images?.sort((a, b) => a.position - b.position)?.[0]
                      ?.public_url ||
                    null;
                  const sellerPhone = sellerWhatsAppMap.get(offer.seller_id);
                  const sellerWaUrl = sellerPhone
                    ? buildWhatsAppUrl(
                        sellerPhone,
                        `Hi! Regarding your ${formatNaira(offer.price_ngn)} offer on my goonucart request "${request.title}" (${shortUrl})`
                      )
                    : null;
                  const buyerWaUrl = buyerWhatsApp
                    ? buildWhatsAppUrl(
                        buyerWhatsApp,
                        `Hi! Thanks for picking my ${formatNaira(offer.price_ngn)} offer for "${request.title}" on goonucart (${shortUrl}). When & where on campus can we meet?`
                      )
                    : null;

                  return (
                    <Card
                      key={offer.id}
                      className={
                        offer.status === "accepted"
                          ? "border-success/50 bg-success/5"
                          : undefined
                      }
                    >
                      <CardContent className="p-4 space-y-3">
                        <div className="flex flex-col gap-3 sm:flex-row">
                          {previewImage && (
                            <div className="relative h-28 w-full sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                              <Image
                                src={previewImage}
                                alt={offer.listing?.title ?? "Offer item photo"}
                                fill
                                sizes="96px"
                                className="object-cover"
                              />
                            </div>
                          )}

                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="text-xl font-extrabold text-primary">
                                  {formatNaira(offer.price_ngn)}
                                </span>
                                <Badge
                                  variant={
                                    comparison.tone === "under"
                                      ? "success"
                                      : comparison.tone === "match"
                                        ? "secondary"
                                        : "accent"
                                  }
                                >
                                  {comparison.label}
                                </Badge>
                              </div>

                              {offer.status === "accepted" && (
                                <Badge variant="success" className="gap-1">
                                  <Trophy className="h-3 w-3" />
                                  Picked Winner
                                </Badge>
                              )}
                              {offer.status === "declined" && (
                                <Badge variant="secondary">Not picked</Badge>
                              )}
                            </div>

                            <p className="text-sm text-foreground/90 leading-relaxed">
                              {offer.message}
                            </p>

                            {offer.listing && (
                              <Link
                                href={`/listings/${offer.listing.id}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-secondary/70 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-secondary"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Linked listing: {offer.listing.title}
                              </Link>
                            )}

                            {offer.seller && (
                              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
                                <Link
                                  href={
                                    offer.seller.username ? `/s/${offer.seller.username}` : "#"
                                  }
                                  className="font-bold text-foreground hover:text-primary"
                                >
                                  {offer.seller.full_name}
                                </Link>
                                {offer.seller.is_verified && <VerifiedBadge size="sm" />}
                                <span className="inline-flex items-center gap-0.5">
                                  <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                                  {offer.seller.rating_count > 0
                                    ? `${Number(offer.seller.rating_avg).toFixed(1)} (${offer.seller.rating_count})`
                                    : "New seller"}
                                </span>
                                <span>• {formatRelativeTime(offer.created_at)}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions row */}
                        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                          {isBuyer && request.status === "open" && offer.status === "pending" && (
                            <form action={acceptOfferAction}>
                              <input type="hidden" name="requestId" value={request.id} />
                              <input type="hidden" name="offerId" value={offer.id} />
                              <Button type="submit" size="sm">
                                <CheckCircle2 className="h-4 w-4" />
                                Pick This Offer
                              </Button>
                            </form>
                          )}

                          {isBuyer && sellerWaUrl && (
                            <Button
                              size="sm"
                              variant={offer.status === "accepted" ? "default" : "outline"}
                              asChild
                              className={
                                offer.status === "accepted"
                                  ? "bg-[#16a34a] text-white hover:bg-[#15803d]"
                                  : undefined
                              }
                            >
                              <a href={sellerWaUrl} target="_blank" rel="noopener noreferrer">
                                <MessageCircle className="h-4 w-4" />
                                Chat Seller on WhatsApp
                              </a>
                            </Button>
                          )}

                          {!isBuyer &&
                            offer.seller_id === user.id &&
                            offer.status === "pending" && (
                              <form action={withdrawOfferAction}>
                                <input type="hidden" name="offerId" value={offer.id} />
                                <input type="hidden" name="requestId" value={request.id} />
                                <Button type="submit" size="sm" variant="ghost">
                                  Withdraw Offer
                                </Button>
                              </form>
                            )}

                          {!isBuyer &&
                            offer.seller_id === user.id &&
                            offer.status === "accepted" && (
                              <div className="flex flex-wrap gap-2">
                                {buyerWaUrl && (
                                  <Button
                                    size="sm"
                                    asChild
                                    className="bg-[#16a34a] text-white hover:bg-[#15803d]"
                                  >
                                    <a href={buyerWaUrl} target="_blank" rel="noopener noreferrer">
                                      <MessageCircle className="h-4 w-4" />
                                      Chat Buyer on WhatsApp
                                    </a>
                                  </Button>
                                )}
                                <form action={createRequestOfferDealAction}>
                                  <input type="hidden" name="requestId" value={request.id} />
                                  <input type="hidden" name="offerId" value={offer.id} />
                                  <input type="hidden" name="buyerId" value={request.buyer_id} />
                                  <input type="hidden" name="agreedPriceNgn" value={offer.price_ngn} />
                                  <Button type="submit" size="sm" variant="accent">
                                    Issue 4-Digit Handover Code
                                  </Button>
                                </form>
                              </div>
                            )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right column: Offer Form (for sellers) + Buyer Info + Safety */}
        <div className="lg:col-span-5 space-y-4">
          {!isBuyer && request.status === "open" && (
            <Card>
              <CardHeader>
                <CardTitle>Make an Offer</CardTitle>
                <CardDescription>
                  Link an existing listing or snap a photo of what you have and state your price.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {user ? (
                  <OfferForm
                    requestId={request.id}
                    buyerBudget={request.budget_ngn}
                    userId={user.id}
                    myActiveListings={myActiveListings}
                  />
                ) : (
                  <Button asChild className="w-full">
                    <Link href={`/login?next=/requests/${request.id}`}>
                      <Lock className="h-4 w-4" />
                      Sign in to respond with an offer
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {buyer && (
            <Card>
              <CardContent className="p-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Requested by
                </p>
                <Link
                  href={buyer.username ? `/s/${buyer.username}` : "#"}
                  className="flex items-center gap-3 group"
                >
                  <Avatar className="h-11 w-11">
                    <AvatarImage src={buyer.avatar_url ?? undefined} alt={buyer.full_name} />
                    <AvatarFallback>{getInitials(buyer.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-foreground truncate group-hover:text-primary">
                        {buyer.full_name}
                      </p>
                      {buyer.is_verified && <VerifiedBadge size="sm" />}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {buyer.username ? `@${buyer.username}` : "Campus buyer"} •{" "}
                      {buyer.hostel_or_area || campus?.short_name || "UNIJOS"}
                    </p>
                  </div>
                </Link>
              </CardContent>
            </Card>
          )}

          <SafetyTipsBox />

          {!isBuyer && (
            <div className="flex justify-end">
              <ReportButton
                targetType="request"
                targetId={request.id}
                label="Report request"
                isSignedIn={Boolean(user)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
