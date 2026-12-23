import Image from "next/image";
import Link from "next/link";
import { ImageOff, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { formatNaira, formatRelativeTime } from "@/lib/utils/format";
import { CONDITION_LABELS, type ListingCondition } from "@/lib/validators/listing";
import type { ListingCardItem } from "@/lib/queries/listings";

export function ListingCard({ listing }: { listing: ListingCardItem }) {
  const cover = listing.images?.[0];
  const conditionLabel =
    CONDITION_LABELS[listing.condition as ListingCondition] ?? listing.condition;

  return (
    <Link
      href={`/listings/${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all hover:border-primary/40 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        {cover ? (
          <Image
            src={cover.public_url}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground/60">
            <ImageOff className="h-7 w-7" />
            <span className="text-[11px] font-medium">No photo</span>
          </div>
        )}

        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {listing.status === "reserved" && (
            <Badge variant="accent" className="shadow-xs">Reserved</Badge>
          )}
          {listing.status === "sold" && (
            <Badge variant="destructive" className="shadow-xs">Sold</Badge>
          )}
          {listing.is_demo && (
            <Badge variant="secondary" className="bg-card/90 shadow-xs">Demo</Badge>
          )}
        </div>

        <span className="absolute bottom-2 left-2 rounded-lg bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
          {conditionLabel}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3 space-y-2">
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-1.5">
            <p className="text-base font-extrabold text-primary leading-tight">
              {formatNaira(listing.price_ngn)}
            </p>
            {listing.is_negotiable && (
              <span className="text-[10px] font-semibold text-muted-foreground shrink-0">
                Negotiable
              </span>
            )}
          </div>

          <h3 className="line-clamp-2 text-sm font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
            {listing.title}
          </h3>
        </div>

        <div className="space-y-1.5 pt-1 border-t border-border/60">
          <div className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 text-brand-orange shrink-0" />
              <span className="truncate">
                {listing.hostel_or_area || listing.campus?.short_name || "UNIJOS"}
              </span>
            </span>
            <span className="shrink-0">{formatRelativeTime(listing.created_at)}</span>
          </div>

          {listing.seller?.is_verified && (
            <VerifiedBadge size="sm" />
          )}
        </div>
      </div>
    </Link>
  );
}
