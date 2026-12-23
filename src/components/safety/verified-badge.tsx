import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface VerifiedBadgeProps {
  size?: "sm" | "md";
  showLabel?: boolean;
  className?: string;
}

export function VerifiedBadge({
  size = "sm",
  showLabel = true,
  className,
}: VerifiedBadgeProps) {
  return (
    <span
      title="Verified Student"
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-primary/12 text-primary font-semibold",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        className
      )}
    >
      <BadgeCheck className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      {showLabel && <span>Verified</span>}
    </span>
  );
}
