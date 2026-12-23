import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  CheckCircle2,
  Flag,
  KeyRound,
  Megaphone,
  ShoppingBag,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security/auth-guards";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminOverviewPage() {
  await requireAdmin();
  const supabase = await createClient();

  const [
    signUpsRes,
    verifiedRes,
    activeListingsRes,
    fulfilledRequestsRes,
    openRequestsRes,
    completedDealsRes,
    pendingVerifsRes,
    openReportsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("is_verified", true),
    supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .gt("expires_at", new Date().toISOString()),
    supabase
      .from("requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "fulfilled"),
    supabase
      .from("requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
    supabase
      .from("deals")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed"),
    supabase
      .from("verification_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
  ]);

  const metrics = [
    {
      label: "Total Sign-ups",
      value: signUpsRes.count ?? 0,
      sub: `${verifiedRes.count ?? 0} verified students`,
      icon: Users,
      href: "/admin/users",
    },
    {
      label: "Active Listings",
      value: activeListingsRes.count ?? 0,
      sub: "Live on campus",
      icon: ShoppingBag,
      href: "/admin/listings",
    },
    {
      label: "Requests Fulfilled",
      value: fulfilledRequestsRes.count ?? 0,
      sub: `${openRequestsRes.count ?? 0} currently open`,
      icon: Megaphone,
      href: "/requests",
    },
    {
      label: "Completed Deals",
      value: completedDealsRes.count ?? 0,
      sub: "Confirmed via 4-digit code",
      icon: KeyRound,
      href: "/admin/listings",
    },
    {
      label: "Pending Verifications",
      value: pendingVerifsRes.count ?? 0,
      sub: "Awaiting Student ID review",
      icon: BadgeCheck,
      href: "/admin/verifications",
      highlight: (pendingVerifsRes.count ?? 0) > 0,
    },
    {
      label: "Open Safety Reports",
      value: openReportsRes.count ?? 0,
      sub: "Needs moderator review",
      icon: Flag,
      href: "/admin/reports",
      highlight: (openReportsRes.count ?? 0) > 0,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Link key={m.label} href={m.href}>
              <Card
                className={
                  m.highlight
                    ? "border-brand-orange/50 hover:border-brand-orange transition-colors"
                    : "hover:border-primary/40 transition-colors"
                }
              >
                <CardContent className="p-5 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground">{m.label}</p>
                    <p className="text-3xl font-extrabold text-foreground">{m.value}</p>
                    <p className="text-xs text-muted-foreground">{m.sub}</p>
                  </div>
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      m.highlight
                        ? "bg-accent text-brand-orange"
                        : "bg-secondary text-primary"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardContent className="p-5 flex items-center gap-3 text-sm text-muted-foreground">
          <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
          <span>
            All admin mutations verify your Postgres role on the server via <code className="font-mono text-xs">requireAdmin()</code> and RLS policies. Student ID photos are deleted from private storage immediately upon approval or rejection.
          </span>
        </CardContent>
      </Card>
    </div>
  );
}
