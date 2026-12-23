import Link from "next/link";
import { CalendarClock, MapPin, MessageSquareText, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { VerifiedBadge } from "@/components/safety/verified-badge";
import { formatNaira, formatRelativeTime } from "@/lib/utils/format";
import { formatNeededBy } from "@/lib/validators/request";
import type { RequestCardItem } from "@/lib/queries/requests";

export function RequestCard({ request }: { request: RequestCardItem }) {
  const deadline = formatNeededBy(request.needed_by);

  return (
    <Link
      href={`/requests/${request.id}`}
      className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-xs transition-all hover:border-brand-orange/50 hover:shadow-md space-y-3"
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {request.status === "fulfilled" ? (
              <Badge variant="success">Fulfilled</Badge>
            ) : (
              <Badge variant="accent">Wanted</Badge>
            )}
            {request.category && (
              <Badge variant="secondary" className="gap-1">
                <Tag className="h-3 w-3" />
                {request.category.name}
              </Badge>
            )}
          </div>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
              deadline.urgent ? "text-brand-orange" : "text-muted-foreground"
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" />
            {deadline.text}
          </span>
        </div>

        <div>
          <h3 className="line-clamp-2 text-base font-extrabold text-foreground group-hover:text-primary transition-colors leading-snug">
            {request.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
            {request.description}
          </p>
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-border/70">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Buyer Budget
            </p>
            <p className="text-lg font-extrabold text-primary leading-tight">
              {formatNaira(request.budget_ngn)}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-2.5 py-1.5 text-xs font-bold text-secondary-foreground">
            <MessageSquareText className="h-3.5 w-3.5 text-primary" />
            {request.offer_count} {request.offer_count === 1 ? "offer" : "offers"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3 w-3 text-brand-orange shrink-0" />
            <span className="truncate">
              {request.hostel_or_area || request.campus?.short_name || "UNIJOS"}
            </span>
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {request.buyer?.is_verified && <VerifiedBadge size="sm" showLabel={false} />}
            <span>{formatRelativeTime(request.created_at)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
