import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, KeyRound, ShieldCheck, XCircle } from "lucide-react";
import { requireUser } from "@/lib/security/auth-guards";
import { getUserDeals } from "@/lib/queries/deals";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatNaira, formatRelativeTime } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "My Deals & Handover Codes",
};

export default async function DealsPage() {
  const { user } = await requireUser();
  const deals = await getUserDeals(user.id);

  const pending = deals.filter((d) => d.status === "pending_handover");
  const past = deals.filter((d) => d.status !== "pending_handover");

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
          <ShieldCheck className="h-3.5 w-3.5" />
          Verified Handovers
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">My Deals &amp; Codes</h1>
        <p className="text-sm text-muted-foreground">
          Confirm campus handovers with 4-digit codes to unlock trusted one-per-side ratings.
        </p>
      </div>

      {deals.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
              <KeyRound className="h-6 w-6" />
            </div>
            <h2 className="text-base font-extrabold">No deals yet</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              When a seller reserves an item for you (or you pick an offer on a Goonu Request), your 4-digit handover deal appears here.
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <Button size="sm" asChild>
                <Link href="/browse">Browse Listings</Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link href="/requests">Goonu Requests</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {pending.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-orange">
                Pending Handover ({pending.length})
              </h2>
              <div className="space-y-2.5">
                {pending.map((deal) => {
                  const isBuyer = deal.buyer_id === user.id;
                  const partner = isBuyer ? deal.seller : deal.buyer;
                  return (
                    <Link
                      key={deal.id}
                      href={`/deals/${deal.id}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-brand-orange/35 bg-card p-4 shadow-xs transition-all hover:border-brand-orange"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="accent">
                            {isBuyer ? "You have 4-digit code" : "Enter buyer's code"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            with {partner?.full_name ?? "Student"}
                          </span>
                        </div>
                        <p className="truncate font-bold text-foreground">{deal.item_title}</p>
                        <p className="text-sm font-extrabold text-primary">
                          {formatNaira(deal.agreed_price_ngn)}
                        </p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-muted-foreground shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {past.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Completed &amp; Past ({past.length})
              </h2>
              <div className="space-y-2.5">
                {past.map((deal) => {
                  const isBuyer = deal.buyer_id === user.id;
                  const partner = isBuyer ? deal.seller : deal.buyer;
                  return (
                    <Link
                      key={deal.id}
                      href={`/deals/${deal.id}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {deal.status === "completed" ? (
                            <Badge variant="success" className="gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Completed
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="gap-1">
                              <XCircle className="h-3 w-3" />
                              {deal.status}
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {isBuyer ? "Bought from" : "Sold to"} {partner?.full_name ?? "Student"} •{" "}
                            {formatRelativeTime(deal.completed_at ?? deal.created_at)}
                          </span>
                        </div>
                        <p className="truncate font-bold text-foreground">{deal.item_title}</p>
                        <p className="text-sm font-bold text-primary">
                          {formatNaira(deal.agreed_price_ngn)}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
