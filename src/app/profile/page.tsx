import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  Edit3,
  ExternalLink,
  ImageOff,
  LogOut,
  MapPin,
  Megaphone,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
} from "lucide-react";
import { requireUser } from "@/lib/security/auth-guards";
import { signOutAction } from "@/actions/auth";
import { renewListingAction, updateListingStatusAction } from "@/actions/listings";
import { getUserOwnListings } from "@/lib/queries/listings";
import { getUserOwnRequests } from "@/lib/queries/requests";
import { isExpiredDate, isExpiringSoon } from "@/lib/validators/listing";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { formatNaira, getInitials } from "@/lib/utils/format";
import { formatWhatsAppDisplay } from "@/lib/utils/whatsapp";

export const metadata: Metadata = {
  title: "My Profile",
};

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const params = await searchParams;
  const { user, profile, whatsappNumber } = await requireUser();
  const [myListings, myRequests] = await Promise.all([
    getUserOwnListings(user.id),
    getUserOwnRequests(user.id),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      {params.welcome === "1" && (
        <div className="rounded-2xl border border-primary/25 bg-primary/8 p-4 text-sm text-foreground">
          <p className="font-bold text-primary">Welcome to goonucart!</p>
          <p className="mt-0.5 text-muted-foreground">
            Your campus profile is ready. You can now post items, submit Goonu Requests, and message fellow students safely on WhatsApp.
          </p>
        </div>
      )}

      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 min-w-0">
              <Avatar className="h-16 w-16 text-base">
                <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.full_name} />
                <AvatarFallback className="text-lg">
                  {getInitials(profile.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-extrabold truncate">{profile.full_name}</h1>
                  {profile.is_verified ? (
                    <VerifiedBadge size="md" />
                  ) : (
                    <Badge variant="secondary">Unverified student</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  @{profile.username} • {user.email}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                    {profile.campus?.name ?? "University of Jos"}
                    {profile.hostel_or_area ? ` — ${profile.hostel_or_area}` : ""}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                    {profile.rating_count > 0
                      ? `${Number(profile.rating_avg).toFixed(1)} (${profile.rating_count})`
                      : "No ratings yet"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {profile.username && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/s/${profile.username}`}>
                    <ExternalLink className="h-4 w-4" />
                    Public Shop
                  </Link>
                </Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <Link href="/profile/settings">
                  <Settings className="h-4 w-4" />
                  Settings
                </Link>
              </Button>
              <form action={signOutAction}>
                <Button type="submit" variant="ghost" size="sm">
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </form>
            </div>
          </div>

          {profile.bio && (
            <p className="mt-4 rounded-xl bg-secondary/50 p-3.5 text-sm text-foreground">
              {profile.bio}
            </p>
          )}

          {whatsappNumber && (
            <p className="mt-3 text-xs text-muted-foreground">
              WhatsApp on file:{" "}
              <span className="font-semibold text-foreground">
                {formatWhatsAppDisplay(whatsappNumber)}
              </span>{" "}
              (visible only to signed-in campus users)
            </p>
          )}
        </CardContent>
      </Card>

      {!profile.is_verified && (
        <Card className="border-primary/25 bg-primary/5">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <BadgeCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-foreground">Get your Verified Student badge</h2>
                <p className="text-sm text-muted-foreground">
                  Upload your campus ID once. Verified students sell faster and appear in the &ldquo;Verified Only&rdquo; filter. Your ID image is permanently deleted right after review.
                </p>
              </div>
            </div>
            <Button size="sm" asChild className="shrink-0">
              <Link href="/profile/verify">Verify student ID</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* My Listings with One-Tap Renew */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              My Listings ({myListings.length})
            </CardTitle>
            <CardDescription>
              Listings auto-expire after 30 days — renew anytime in one tap.
            </CardDescription>
          </div>
          <Button size="sm" asChild>
            <Link href="/listings/new">
              <Plus className="h-4 w-4" />
              Post Item
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {myListings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center space-y-2">
              <p className="text-sm font-semibold">You haven&apos;t posted any listings yet</p>
              <p className="text-xs text-muted-foreground">
                Turn unused gadgets, textbooks, or hostel items into cash in under 60 seconds.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {myListings.map((item) => {
                const cover = item.images?.[0];
                const expired = item.status === "expired" || isExpiredDate(item.expires_at);
                const expiringSoon = !expired && isExpiringSoon(item.expires_at, 7);

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <Link
                      href={`/listings/${item.id}`}
                      className="flex items-center gap-3 min-w-0 flex-1"
                    >
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                        {cover ? (
                          <Image
                            src={cover.public_url}
                            alt={item.title}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                            <ImageOff className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-foreground">
                            {item.title}
                          </p>
                          {expired ? (
                            <Badge variant="destructive">Expired</Badge>
                          ) : item.status === "sold" ? (
                            <Badge variant="secondary">Sold</Badge>
                          ) : item.status === "reserved" ? (
                            <Badge variant="accent">Reserved</Badge>
                          ) : (
                            <Badge variant="success">Active</Badge>
                          )}
                        </div>
                        <p className="text-sm font-extrabold text-primary">
                          {formatNaira(item.price_ngn)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {expired
                            ? "Expired — tap Renew to relist for 30 days"
                            : `Expires ${new Date(item.expires_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}`}
                        </p>
                      </div>
                    </Link>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(expired || expiringSoon || item.status === "active") && (
                        <form action={renewListingAction}>
                          <input type="hidden" name="listingId" value={item.id} />
                          <Button
                            type="submit"
                            size="sm"
                            variant={expired || expiringSoon ? "default" : "outline"}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Renew
                          </Button>
                        </form>
                      )}

                      {item.status !== "sold" && (
                        <form action={updateListingStatusAction}>
                          <input type="hidden" name="listingId" value={item.id} />
                          <input type="hidden" name="status" value="sold" />
                          <Button type="submit" size="sm" variant="secondary">
                            Mark Sold
                          </Button>
                        </form>
                      )}

                      <Button size="sm" variant="ghost" asChild>
                        <Link href={`/listings/${item.id}/edit`}>
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* My Goonu Requests */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-brand-orange" />
              My Goonu Requests ({myRequests.length})
            </CardTitle>
            <CardDescription>
              Compare seller offers and pick the best deal.
            </CardDescription>
          </div>
          <Button size="sm" variant="accent" asChild>
            <Link href="/requests/new">
              <Plus className="h-4 w-4" />
              Post Request
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {myRequests.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              You haven&apos;t posted any Goonu Requests yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {myRequests.map((req) => (
                <Link
                  key={req.id}
                  href={`/requests/${req.id}`}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:text-primary transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-foreground">{req.title}</p>
                      <Badge
                        variant={
                          req.status === "fulfilled"
                            ? "success"
                            : req.status === "open"
                              ? "accent"
                              : "secondary"
                        }
                      >
                        {req.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Budget {formatNaira(req.budget_ngn)} • {req.offer_count}{" "}
                      {req.offer_count === 1 ? "offer" : "offers"}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-primary shrink-0">View →</span>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="h-4 w-4 text-brand-orange" />
              Goonu Requests
            </CardTitle>
            <CardDescription>Items you asked campus sellers for</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="secondary" asChild className="w-full">
              <Link href="/requests">View requests</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-success" />
              Deals &amp; Codes
            </CardTitle>
            <CardDescription>Handovers &amp; verified ratings</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="secondary" asChild className="w-full">
              <Link href="/deals">Open deals</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Package className="h-4 w-4 text-primary" />
              Move-out Bundles
            </CardTitle>
            <CardDescription>Sell room sets together</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="secondary" asChild className="w-full">
              <Link href="/bundles">Explore bundles</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
