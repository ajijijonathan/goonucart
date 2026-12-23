import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Home as HomeIcon,
  MapPin,
  Megaphone,
  Package,
  Plus,
  Search,
  ShieldCheck,
  Shirt,
  Smartphone,
  Sparkles,
  Tag,
  Ticket,
  Utensils,
  Wrench,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { searchListings } from "@/lib/queries/listings";
import { searchRequests } from "@/lib/queries/requests";
import { ListingCard } from "@/components/listings/listing-card";
import { RequestCard } from "@/components/requests/request-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  smartphone: Smartphone,
  "book-open": BookOpen,
  shirt: Shirt,
  utensils: Utensils,
  wrench: Wrench,
  home: HomeIcon,
  ticket: Ticket,
  package: Package,
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ account_deleted?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const [{ data: campus }, { data: categories }, latestListings, openRequests] = await Promise.all([
    supabase
      .from("campuses")
      .select("id, name, short_name, city, state, areas")
      .eq("slug", "unijos")
      .maybeSingle(),
    supabase
      .from("categories")
      .select("id, name, slug, icon, description")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    searchListings({ sort: "newest", page: 1, pageSize: 8 }),
    searchRequests({ status: "open", sort: "newest", page: 1, pageSize: 3 }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-10">
      {params.account_deleted === "1" && (
        <div
          role="status"
          className="rounded-2xl border border-success/30 bg-success/10 p-4 text-sm text-success"
        >
          Your account and personal data have been permanently deleted in line with NDPA 2023.
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-xs">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-brand-orange/10 blur-3xl" />

        <div className="relative max-w-2xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1.5 py-1 px-3">
              <MapPin className="h-3.5 w-3.5 text-brand-orange" />
              <span>{campus ? `${campus.name} (${campus.short_name})` : "University of Jos (UNIJOS)"}</span>
            </Badge>
            <Badge variant="accent" className="gap-1 py-1 px-3">
              <Sparkles className="h-3.5 w-3.5" />
              Two-way Campus Trade
            </Badge>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl leading-[1.12]">
            Buy, sell &amp;{" "}
            <span className="text-primary">request</span> anything on campus.
          </h1>

          <p className="text-base text-muted-foreground sm:text-lg leading-relaxed">
            Can&apos;t find that textbook, power bank, or hostel fan? Post a{" "}
            <strong className="text-foreground">Goonu Request</strong> with your budget in ₦ and let verified students on campus send you offers.
          </p>

          {/* Search bar */}
          <form action="/browse" method="GET" className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                name="q"
                placeholder="Search laptops, GST handouts, phones, food..."
                aria-label="Search campus listings"
                className="h-12 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Button type="submit" size="lg" className="sm:px-7">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button asChild>
              <Link href="/requests/new">
                <Megaphone className="h-4 w-4" />
                Post a Goonu Request
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/listings/new">
                Sell an item in 60s
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Browse by Category</h2>
            <p className="text-sm text-muted-foreground">
              Everything students trade across Permanent Site, Bauchi Road &amp; hostels
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/browse">
              See all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(categories ?? []).map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon] ?? Tag;
            return (
              <Link
                key={cat.id}
                href={`/browse?category=${cat.slug}`}
                className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">{cat.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {cat.description ?? "Explore items"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Latest Active Listings */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Fresh on Campus</h2>
            <p className="text-sm text-muted-foreground">
              Latest student listings at {campus?.short_name ?? "UNIJOS"}
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/browse">
              Browse all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {latestListings.items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card p-8 text-center space-y-3">
            <p className="text-base font-bold text-foreground">
              Be the first to list an item on {campus?.short_name ?? "UNIJOS"}!
            </p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Got textbooks, gadgets, fashion, snacks, or services to offer fellow students? It takes less than 60 seconds.
            </p>
            <Button asChild size="sm">
              <Link href="/listings/new">
                <Plus className="h-4 w-4" />
                Post the first listing
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
            {latestListings.items.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>

      {/* Live Goonu Requests Teaser */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Live Goonu Requests</h2>
            <p className="text-sm text-muted-foreground">
              Students actively looking to buy — send an offer if you have it!
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/requests">
              All requests
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {openRequests.items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-brand-orange/35 bg-card p-7 text-center space-y-3">
            <p className="text-base font-bold text-foreground">
              Need something specific on {campus?.short_name ?? "UNIJOS"}?
            </p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Post your budget and deadline so sellers across hostels can pitch you offers.
            </p>
            <Button variant="accent" size="sm" asChild>
              <Link href="/requests/new">
                <Megaphone className="h-4 w-4" />
                Post a Goonu Request
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {openRequests.items.map((req) => (
              <RequestCard key={req.id} request={req} />
            ))}
          </div>
        )}
      </section>

      {/* Signature Two-Way Trade Highlights */}
      <section className="grid gap-4 md:grid-cols-3">
        <Card className="border-brand-orange/25 bg-card">
          <CardContent className="p-5 space-y-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-brand-orange">
              <Megaphone className="h-5 w-5" />
            </div>
            <h3 className="text-base font-extrabold">Goonu Requests</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Post &ldquo;I need X, budget ₦Y, by Friday&rdquo;. Compare offers from campus sellers side-by-side and pick the best deal.
            </p>
            <Link
              href="/requests"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Explore Requests <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card className="border-primary/25 bg-card">
          <CardContent className="p-5 space-y-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Package className="h-5 w-5" />
            </div>
            <h3 className="text-base font-extrabold">Move-out Bundles</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Graduating or relocating? Sell your mattress, fan, gas cylinder, and reading lamp as one discounted set or per item.
            </p>
            <Link
              href="/bundles"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              View Bundles <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card className="border-success/25 bg-card">
          <CardContent className="p-5 space-y-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success/12 text-success">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-extrabold">Verified Deals &amp; Safety</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Student ID badges, hidden WhatsApp contacts for signed-in students only, and 4-digit handover codes for verified ratings.
            </p>
            <Link
              href="/profile/verify"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              <BadgeCheck className="h-4 w-4" /> Get Verified
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
