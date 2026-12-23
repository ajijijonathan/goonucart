import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Star,
  XCircle,
} from "lucide-react";
import { requireUser } from "@/lib/security/auth-guards";
import { getDealDetail } from "@/lib/queries/deals";
import { cancelDealAction } from "@/actions/deals";
import { VerifyCodeForm } from "@/components/deals/verify-code-form";
import { RatingForm } from "@/components/deals/rating-form";
import { SafetyTipsBox } from "@/components/safety/safety-tips-box";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNaira, formatRelativeTime } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Deal Handover & Rating",
};

export default async function DealDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const qs = await searchParams;
  const { user } = await requireUser();

  const detail = await getDealDetail(id, user.id);
  if (!detail) {
    notFound();
  }

  const { deal, buyerPlainCode, ratings } = detail;
  const isBuyer = deal.buyer_id === user.id;
  const isSeller = deal.seller_id === user.id;

  const seller = deal.seller as {
    id: string;
    username: string | null;
    full_name: string;
    is_verified: boolean;
  } | null;
  const buyer = deal.buyer as {
    id: string;
    username: string | null;
    full_name: string;
    is_verified: boolean;
  } | null;

  const counterpart = isBuyer ? seller : buyer;
  const myExistingRating = ratings.find((r) => r.rater_id === user.id);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/deals">
          <ArrowLeft className="h-4 w-4" />
          All deals
        </Link>
      </Button>

      {qs.created === "1" && (
        <div
          role="status"
          className="rounded-2xl border border-primary/25 bg-primary/8 p-4 text-sm text-foreground"
        >
          <p className="font-bold text-primary">Deal reserved &amp; 4-digit code issued!</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            The buyer has received a private 4-digit handover code. Meet on campus and enter their code once they inspect the item.
          </p>
        </div>
      )}

      {/* Deal Summary Card */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {deal.status === "pending_handover" && (
              <Badge variant="accent" className="gap-1">
                <KeyRound className="h-3.5 w-3.5" />
                Pending Campus Handover
              </Badge>
            )}
            {deal.status === "completed" && (
              <Badge variant="success" className="gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Completed Deal
              </Badge>
            )}
            {(deal.status === "cancelled" || deal.status === "expired") && (
              <Badge variant="secondary" className="gap-1">
                <XCircle className="h-3.5 w-3.5" />
                {deal.status}
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">
              Created {formatRelativeTime(deal.created_at)}
            </span>
          </div>

          <div>
            <h1 className="text-xl font-extrabold">{deal.item_title}</h1>
            <p className="mt-1 text-2xl font-extrabold text-primary">
              {formatNaira(deal.agreed_price_ngn)}
            </p>
          </div>

          <div className="grid gap-2 rounded-xl bg-secondary/50 p-3.5 text-xs sm:grid-cols-2">
            <div>
              <span className="text-muted-foreground">Seller: </span>
              <Link
                href={seller?.username ? `/s/${seller.username}` : "#"}
                className="font-bold text-foreground hover:text-primary"
              >
                {seller?.full_name ?? "Seller"}
              </Link>
              {seller?.is_verified && (
                <VerifiedBadge size="sm" showLabel={false} className="ml-1" />
              )}
            </div>
            <div>
              <span className="text-muted-foreground">Buyer: </span>
              <Link
                href={buyer?.username ? `/s/${buyer.username}` : "#"}
                className="font-bold text-foreground hover:text-primary"
              >
                {buyer?.full_name ?? "Buyer"}
              </Link>
              {buyer?.is_verified && (
                <VerifiedBadge size="sm" showLabel={false} className="ml-1" />
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {deal.listing_id && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/listings/${deal.listing_id}`}>View listing</Link>
              </Button>
            )}
            {deal.request_id && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/requests/${deal.request_id}`}>View request</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Pending Handover: Buyer sees private 4-digit code; Seller enters code */}
      {deal.status === "pending_handover" && (
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              {isBuyer ? "Your Private 4-Digit Handover Code" : "Confirm Handover at Meetup"}
            </CardTitle>
            <CardDescription>
              {isBuyer
                ? "Only you can see this code. Read it out to the seller ONLY after you inspect and accept the item."
                : "Ask the buyer for their 4-digit code once they inspect the item to complete the sale."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isBuyer ? (
              <div className="space-y-4">
                <div className="rounded-2xl border-2 border-dashed border-primary/40 bg-primary/6 py-6 text-center">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Handover Code
                  </p>
                  <p className="mt-2 font-mono text-5xl font-extrabold tracking-[0.45em] text-primary pl-4">
                    {buyerPlainCode ?? "----"}
                  </p>
                </div>
                <div className="flex items-start gap-2 rounded-xl bg-accent p-3 text-xs text-accent-foreground">
                  <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>
                    Never send this code over WhatsApp before meeting in person and checking the item.
                  </span>
                </div>
              </div>
            ) : isSeller ? (
              <VerifyCodeForm dealId={deal.id} attemptsUsed={deal.verify_attempts} />
            ) : null}

            <div className="border-t border-border pt-3 flex justify-end">
              <form action={cancelDealAction}>
                <input type="hidden" name="dealId" value={deal.id} />
                <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground">
                  Cancel Deal &amp; Release Item
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Completed Deal: Verified One-Per-Side Rating */}
      {deal.status === "completed" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
              Verified Deal Ratings
            </CardTitle>
            <CardDescription>
              Only confirmed 4-digit handover deals can leave a rating — one per side.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {!myExistingRating && (isBuyer || isSeller) ? (
              <RatingForm
                dealId={deal.id}
                counterpartName={counterpart?.full_name ?? "your trade partner"}
              />
            ) : (
              <div className="rounded-xl bg-success/10 p-3 text-xs font-semibold text-success">
                You&apos;ve submitted your verified rating for this deal.
              </div>
            )}

            {ratings.length > 0 && (
              <div className="space-y-2.5 border-t border-border pt-4">
                {ratings.map((rev) => {
                  const rater = rev.rater as { full_name: string; username: string | null } | null;
                  return (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-border bg-secondary/30 p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">
                          {rater?.full_name ?? "Student"}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-500">
                          <Star className="h-3.5 w-3.5 fill-amber-500" />
                          {rev.score} / 5
                        </span>
                      </div>
                      {rev.comment && (
                        <p className="text-sm text-foreground/90">{rev.comment}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <SafetyTipsBox />
    </div>
  );
}
