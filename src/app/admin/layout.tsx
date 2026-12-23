import Link from "next/link";
import {
  BadgeCheck,
  BarChart3,
  Flag,
  Layers,
  Shield,
  ShoppingBag,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/security/auth-guards";
import { Badge } from "@/components/ui/badge";

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", icon: BarChart3 },
  { href: "/admin/verifications", label: "Verifications", icon: BadgeCheck },
  { href: "/admin/reports", label: "Reports", icon: Flag },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/listings", label: "Listings", icon: ShoppingBag },
  { href: "/admin/taxonomy", label: "Campuses & Categories", icon: Layers },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Server-side DB role check — never UI-only!
  const { profile } = await requireAdmin();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold leading-none">Admin &amp; Safety Console</h1>
              <Badge variant="secondary" className="capitalize">
                {profile.role}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Server-guarded campus moderation &amp; marketplace operations
            </p>
          </div>
        </div>

        <nav aria-label="Admin sections" className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-secondary/50 px-3 py-2 text-xs font-semibold text-foreground hover:bg-secondary transition-colors"
              >
                <Icon className="h-3.5 w-3.5 text-primary" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {children}
    </div>
  );
}
