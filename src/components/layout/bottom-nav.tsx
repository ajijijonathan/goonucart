"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Home, Megaphone, Plus, User } from "lucide-react";
import { LiveUnreadPill } from "@/components/alerts/realtime-unread-badge";
import { cn } from "@/lib/utils/cn";

interface BottomNavProps {
  userId?: string;
  unreadCount?: number;
}

export function BottomNav({ userId, unreadCount = 0 }: BottomNavProps) {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" || p.startsWith("/browse") },
    { href: "/requests", label: "Requests", icon: Megaphone, match: (p: string) => p.startsWith("/requests") },
    { href: "/listings/new", label: "Post", icon: Plus, isCenter: true, match: (p: string) => p === "/listings/new" },
    { href: "/alerts", label: "Alerts", icon: Bell, badge: unreadCount, match: (p: string) => p.startsWith("/alerts") },
    { href: "/profile", label: "Profile", icon: User, match: (p: string) => p.startsWith("/profile") || p.startsWith("/deals") },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-md md:hidden pb-safe"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center px-1 pt-1.5 pb-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);

          if (item.isCenter) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center justify-center gap-0.5"
              >
                <span className="flex h-11 w-11 -mt-4 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md ring-4 ring-card transition-transform active:scale-95">
                  <Icon className="h-5 w-5 stroke-[2.5]" />
                </span>
                <span className="text-[11px] font-semibold text-primary">
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors",
                active
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span className="relative">
                <Icon className={cn("h-5 w-5", active && "stroke-[2.4]")} />
                {item.href === "/alerts" ? (
                  <LiveUnreadPill
                    userId={userId}
                    initialCount={unreadCount}
                    className="absolute -top-1.5 -right-2"
                  />
                ) : null}
              </span>
              <span className="text-[11px] leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
