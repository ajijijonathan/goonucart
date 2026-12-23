import Link from "next/link";
import { Bell, MapPin, Megaphone, Package, Plus, Shield, User } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LiveUnreadPill } from "@/components/alerts/realtime-unread-badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils/format";
import type { ProfileWithCampus } from "@/lib/security/auth-guards";

interface NavbarProps {
  profile: ProfileWithCampus | null;
  unreadCount?: number;
}

export function Navbar({ profile, unreadCount = 0 }: NavbarProps) {
  const isAdmin = profile?.role === "admin" || profile?.role === "moderator";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo />
          <div className="hidden sm:inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
            <MapPin className="h-3.5 w-3.5 text-brand-orange shrink-0" />
            <span className="truncate max-w-[140px]">
              {profile?.campus?.short_name ?? "UNIJOS"}
            </span>
          </div>
        </div>

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/browse">Browse</Link>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/requests" className="gap-1.5">
              <Megaphone className="h-4 w-4 text-brand-orange" />
              Goonu Requests
            </Link>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/bundles" className="gap-1.5">
              <Package className="h-4 w-4 text-primary" />
              Bundles
            </Link>
          </Button>
          {isAdmin && (
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin" className="gap-1.5">
                <Shield className="h-4 w-4 text-primary" />
                Admin
              </Link>
            </Button>
          )}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />

          {profile ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="relative hidden md:inline-flex"
                aria-label="Alerts"
              >
                <Link href="/alerts">
                  <Bell className="h-5 w-5" />
                  <LiveUnreadPill userId={profile.id} initialCount={unreadCount} />
                </Link>
              </Button>
              <Button size="sm" asChild className="hidden md:inline-flex">
                <Link href="/listings/new">
                  <Plus className="h-4 w-4" />
                  Post
                </Link>
              </Button>
              <Link
                href="/profile"
                className="inline-flex items-center gap-2 rounded-full p-0.5 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Go to profile"
              >
                <Avatar className="h-9 w-9">
                  <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.full_name} />
                  <AvatarFallback>{getInitials(profile.full_name)}</AvatarFallback>
                </Avatar>
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/signup">
                  <User className="h-4 w-4 sm:hidden" />
                  <span>Join</span>
                </Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
