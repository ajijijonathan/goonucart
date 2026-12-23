import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ImageOff,
  Lock,
  MapPin,
  MessageCircle,
  Package,
  Star,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";
import { getBundleDetail } from "@/lib/queries/bundles";
import { computeBundleSavings } from "@/lib/validators/bundle";
import { CONDITION_LABELS, type ListingCondition } from "@/lib/validators/listing";
import {
  deleteBundleAction,
  toggleBundleItemSoldAction,
  updateBundleStatusAction,
} from "@/actions/bundles";
import { ShareCardButton } from "@/components/share/share-card-button";
import { SafetyTipsBox } from "@/components/safety/safety-tips-box";
import { ReportButton } from "@/components/safety/report-button";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatNaira, formatRelativeTime, getInitials } from "@/lib/utils/format";
import { buildWhatsAppUrl } from "@/lib/utils/whatsapp";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const bundle = await getBundleDetail(id);
  if (!bundle) return { title: "Bundle not found" };
  return {
    title: `${bundle.title} — ${formatNaira(bundle.bundle_price_ngn)} Move-out Bundle`,
    description: bundle.description.slice(0, 155),
  };
}

export default async function BundleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const qs = await searchParams;
  const bundle = await getBundleDetail(id);

  if (!bundle) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isOwner = user?.id === bundle.seller_id;
  const seller = bundle.seller as {
    id: string;
    username: string | null;
    full_name: string;
    avatar_url: string | null;
    hostel_or_area: string;
    is_verified: boolean;
    rating_avg: number;
    rating_count: number;
  } | null;
  const campus = bundle.campus as { id: string; name: string; short_name: string } | null;

  const shortUrl = `${getSiteUrl()}/b/${bundle.short_code}`;
  const savings = computeBundleSavings(bundle.bundle_price_ngn, bundle.items);

  let whatsappHref: string | null = null;
  if (user && seller && !isOwner) {
    const { data: contact } = await supabase
      .from("profile_contacts")
      .select("whatsapp_number")
      .eq("user_id", seller.id)
      .maybeSingle();

    if (contact?.whatsapp_number) {
      whatsappHref = buildWhatsAppUrl(
        contact.whatsapp_number,
        `Hi! I'm interested in your Move-out Bundle "${bundle.title}" (${formatNaira(bundle.bundle_price_ngn)}) on goonucart.\n${shortUrl}`
      );
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/bundles">
          <ArrowLeft className="h-4 w-4" />
          All Move-out Bundles
        </Link>
      </Button>

      {qs.created === "1" && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-success/30 bg-success/10 p-4 text-sm font-medium text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Your Move-out Bundle is live! Share the 9:16 card to WhatsApp Status to sell faster.</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Items Breakdown */}
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" />
                  Items Included ({bundle.items.length})
                </h2>
                <span className="text-xs text-muted-foreground">
                  Individual total: <strong>{formatNaira(savings.individualTotal)}</strong>
                </span>
              </div>

              <div className="divide-y divide-border">
                {bundle.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3.5 py-3.5 first:pt-1 last:pb-0"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                      {item.photo_url ? (
                        <Image
                          src={item.photo_url}
                          alt={item.title}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground/45">
                          <ImageOff className="h-5 w-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p
                          className={`text-sm font-bold ${
                            item.is_sold
                              ? "line-through text-muted-foreground"
                              : "text-foreground"
                          }`}
                        >
                          {item.title}
                        </p>
                        {item.is_sold && <Badge variant="secondary">Sold</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {CONDITION_LABELS[item.condition as ListingCondition] ?? item.condition} •
                        Individual:{" "}
                        <strong className="text-foreground">
                          {formatNaira(item.individual_price_ngn)}
                        </strong>
                      </p>
                    </div>

                    {isOwner && (
                      <form action={toggleBundleItemSoldAction}>
                        <input type="hidden" name="bundleId" value={bundle.id} />
                        <input type="hidden" name="itemId" value={item.id} />
                        <input type="hidden" name="nextSold" value={String(!item.is_sold)} />
                        <Button type="submit" size="sm" variant="outline" className="h-8 text-xs">
                          {item.is_sold ? "Mark Available" : "Mark Sold"}
                        </Button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-2">
              <h2 className="text-base font-extrabold">About this Bundle</h2>
              <p className="whitespace-pre-line text-sm text-foreground/90 leading-relaxed">
                {bundle.description}
              </p>
              <p className="pt-2 text-xs text-muted-foreground">
                Posted {formatRelativeTime(bundle.created_at)} • Short link:{" "}
                <span className="font-mono">/b/{bundle.short_code}</span>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Right: Bundle Price, Share Card, Contact & Safety */}
        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {bundle.status === "active" && <Badge variant="success">Available</Badge>}
                {bundle.status === "reserved" && <Badge variant="accent">Reserved</Badge>}
                {bundle.status === "sold" && <Badge variant="destructive">Sold</Badge>}
                {savings.savingsNgn > 0 && (
                  <Badge variant="accent">
                    Save {formatNaira(savings.savingsNgn)} ({savings.savingsPercent}% off)
                  </Badge>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Whole Bundle Price
                </p>
                <div className="flex items-baseline gap-2.5 mt-0.5">
                  <p className="text-3xl font-extrabold text-primary">
                    {formatNaira(bundle.bundle_price_ngn)}
                  </p>
                  {savings.individualTotal > bundle.bundle_price_ngn && (
                    <span className="text-sm text-muted-foreground line-through">
                      {formatNaira(savings.individualTotal)}
                    </span>
                  )}
                </div>
                <h1 className="mt-1.5 text-xl font-extrabold leading-snug">{bundle.title}</h1>
              </div>

              <div className="space-y-1 text-sm text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-brand-orange shrink-0" />
                  {bundle.hostel_or_area}
                  {campus ? ` • ${campus.name}` : ""}
                </p>
                {bundle.move_out_date && (
                  <p className="flex items-center gap-1.5 text-brand-orange font-semibold text-xs">
                    <Calendar className="h-4 w-4 shrink-0" />
                    Moving out by{" "}
                    {new Date(`${bundle.move_out_date}T00:00:00`).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                )}
              </div>

              {/* Share Card */}
              <div className="border-t border-border pt-3">
                <ShareCardButton
                  type="bundle"
                  id={bundle.id}
                  shortCode={bundle.short_code}
                  title={bundle.title}
                  shortUrl={shortUrl}
                />
              </div>

              {isOwner ? (
                <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
                  {bundle.status !== "sold" ? (
                    <form action={updateBundleStatusAction}>
                      <input type="hidden" name="bundleId" value={bundle.id} />
                      <input type="hidden" name="status" value="sold" />
                      <Button type="submit" size="sm" variant="secondary" className="w-full">
                        Mark Bundle Sold
                      </Button>
                    </form>
                  ) : (
                    <form action={updateBundleStatusAction}>
                      <input type="hidden" name="bundleId" value={bundle.id} />
                      <input type="hidden" name="status" value="active" />
                      <Button type="submit" size="sm" variant="secondary" className="w-full">
                        Reopen Bundle
                      </Button>
                    </form>
                  )}

                  <form action={deleteBundleAction}>
                    <input type="hidden" name="bundleId" value={bundle.id} />
                    <Button type="submit" size="sm" variant="destructive" className="w-full">
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="space-y-3 border-t border-border pt-3">
                  {bundle.status === "sold" ? (
                    <Button disabled className="w-full">
                      Bundle Sold
                    </Button>
                  ) : user ? (
                    whatsappHref ? (
                      <Button
                        asChild
                        size="lg"
                        className="w-full bg-[#16a34a] text-white hover:bg-[#15803d]"
                      >
                        <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                          <MessageCircle className="h-5 w-5" />
                          Chat Seller on WhatsApp
                        </a>
                      </Button>
                    ) : (
                      <p className="text-center text-xs text-muted-foreground">
                        Seller has not added a WhatsApp number yet.
                      </p>
                    )
                  ) : (
                    <Button asChild size="lg" className="w-full">
                      <Link href={`/login?next=/bundles/${bundle.id}`}>
                        <Lock className="h-4 w-4" />
                        Sign in to Chat on WhatsApp
                      </Link>
                    </Button>
                  )}

                  <SafetyTipsBox />

                  <div className="flex justify-end">
                    <ReportButton
                      targetType="bundle"
                      targetId={bundle.id}
                      label="Report bundle"
                      isSignedIn={Boolean(user)}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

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
                      @{seller.username ?? "student"} •{" "}
                      <span className="inline-flex items-center gap-0.5">
                        <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                        {seller.rating_count > 0
                          ? `${Number(seller.rating_avg).toFixed(1)} (${seller.rating_count})`
                          : "New seller"}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-primary shrink-0">View shop →</span>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
