import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Calendar, MapPin, Package, Plus } from "lucide-react";
import { getActiveBundles } from "@/lib/queries/bundles";
import { computeBundleSavings } from "@/lib/validators/bundle";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatNaira, formatRelativeTime } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Move-out Bundles",
  description:
    "Grab discounted multi-item room clearance sets from graduating and relocating students on campus.",
};

export default async function BundlesPage() {
  const bundles = await getActiveBundles();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
            <Package className="h-3.5 w-3.5" />
            Graduating &amp; Relocating Sets
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Move-out Bundles
          </h1>
          <p className="text-sm text-muted-foreground">
            Save big buying complete hostel/room sets — or inquire about individual items inside.
          </p>
        </div>

        <Button asChild>
          <Link href="/bundles/new">
            <Plus className="h-4 w-4" />
            Create Bundle
          </Link>
        </Button>
      </div>

      {bundles.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Package className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold">No Move-out Bundles live yet</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Clearing out your room after exams? Bundle your mattress, fan, kettle, and gas cylinder together for a quick campus sale.
            </p>
          </div>
          <Button asChild>
            <Link href="/bundles/new">
              <Plus className="h-4 w-4" />
              Post the first Move-out Bundle
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {bundles.map((bundle) => {
            const savings = computeBundleSavings(bundle.bundle_price_ngn, bundle.items);
            const coverPhoto = bundle.items.find((i) => i.photo_url)?.photo_url ?? null;
            const remainingCount = bundle.items.filter((i) => !i.is_sold).length;

            return (
              <Link
                key={bundle.id}
                href={`/bundles/${bundle.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div className="relative h-44 w-full bg-muted overflow-hidden">
                  {coverPhoto ? (
                    <Image
                      src={coverPhoto}
                      alt={bundle.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-primary/60 bg-primary/5">
                      <Package className="h-9 w-9" />
                      <span className="text-xs font-bold">{remainingCount} items in bundle</span>
                    </div>
                  )}

                  <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                    <Badge variant="default" className="shadow-xs">
                      {remainingCount} items
                    </Badge>
                    {savings.savingsNgn > 0 && (
                      <Badge variant="success" className="bg-card/95 shadow-xs">
                        Save {savings.savingsPercent}%
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-extrabold text-primary">
                        {formatNaira(bundle.bundle_price_ngn)}
                      </span>
                      {savings.individualTotal > bundle.bundle_price_ngn && (
                        <span className="text-xs text-muted-foreground line-through">
                          {formatNaira(savings.individualTotal)}
                        </span>
                      )}
                    </div>

                    <h3 className="line-clamp-2 text-base font-extrabold text-foreground group-hover:text-primary transition-colors">
                      {bundle.title}
                    </h3>

                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {bundle.items.slice(0, 3).map((it) => (
                        <li key={it.id} className="flex items-center justify-between gap-2">
                          <span className={`truncate ${it.is_sold ? "line-through opacity-50" : ""}`}>
                            • {it.title}
                          </span>
                          <span className="shrink-0 font-semibold">
                            {formatNaira(it.individual_price_ngn)}
                          </span>
                        </li>
                      ))}
                      {bundle.items.length > 3 && (
                        <li className="text-[11px] font-semibold text-primary">
                          +{bundle.items.length - 3} more items
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="h-3 w-3 text-brand-orange shrink-0" />
                      <span className="truncate">{bundle.hostel_or_area}</span>
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {bundle.move_out_date && (
                        <span className="inline-flex items-center gap-0.5 text-brand-orange font-semibold">
                          <Calendar className="h-3 w-3" />
                          {new Date(`${bundle.move_out_date}T00:00:00`).toLocaleDateString("en-NG", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      )}
                      {bundle.seller?.is_verified && (
                        <VerifiedBadge size="sm" showLabel={false} />
                      )}
                      <span>{formatRelativeTime(bundle.created_at)}</span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
