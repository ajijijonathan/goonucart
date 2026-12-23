import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5 group", className)}
      aria-label="goonucart home"
    >
      <div className="relative h-9 w-9 overflow-hidden rounded-xl border border-border bg-[#faf9f6] shadow-xs shrink-0">
        <Image
          src="/images/logo.jpeg"
          alt="goonucart logo"
          fill
          sizes="36px"
          className="object-cover scale-[1.85] translate-y-[4%]"
          priority
        />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-lg font-extrabold tracking-tight text-foreground">
            goonu<span className="text-primary">cart</span>
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">
            campus marketplace
          </span>
        </div>
      )}
    </Link>
  );
}
