import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Megaphone, Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserWithProfile } from "@/lib/security/auth-guards";
import {
  getUserFollowedCategoryIds,
  searchRequests,
} from "@/lib/queries/requests";
import { parseRequestSearchParams } from "@/lib/validators/request";
import { RequestCard } from "@/components/requests/request-card";
import { CategoryFollowBar } from "@/components/requests/category-follow-bar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Goonu Requests — Two-Way Campus Trade",
  description:
    "Browse what students on campus need right now, submit offers, or post your own Goonu Request with your budget.",
};

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const filters = parseRequestSearchParams(rawParams);

  const supabase = await createClient();
  const [{ user, profile }, { data: categories }, { data: defaultCampus }, results] =
    await Promise.all([
      getCurrentUserWithProfile(),
      supabase
        .from("categories")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("campuses")
        .select("id, name, short_name")
        .eq("slug", "unijos")
        .maybeSingle(),
      searchRequests(filters),
    ]);

  const activeCampusId = profile?.campus_id ?? defaultCampus?.id ?? "";
  const activeCampusShort = profile?.campus?.short_name ?? defaultCampus?.short_name ?? "UNIJOS";

  const followedCategoryIds =
    user && activeCampusId
      ? await getUserFollowedCategoryIds(user.id, activeCampusId)
      : [];

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      q: filters.q,
      category: filters.category,
      status: filters.status === "fulfilled" ? "fulfilled" : undefined,
      sort: filters.sort !== "newest" ? filters.sort : undefined,
      page: filters.page && filters.page > 1 ? String(filters.page) : undefined,
      ...overrides,
    };
    for (const [k, v] of Object.entries(merged)) {
      if (v) p.set(k, v);
    }
    const qs = p.toString();
    return qs ? `/requests?${qs}` : "/requests";
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-orange">
            <Megaphone className="h-3.5 w-3.5" />
            Two-Way Marketplace
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Goonu Requests
          </h1>
          <p className="text-sm text-muted-foreground">
            Buyers post what they need &amp; their budget. Sellers respond with competing offers.
          </p>
        </div>

        <Button variant="accent" asChild>
          <Link href="/requests/new">
            <Plus className="h-4 w-4" />
            Post a Request
          </Link>
        </Button>
      </div>

      {/* Category follow bar for signed-in sellers */}
      {user && activeCampusId && (categories?.length ?? 0) > 0 && (
        <CategoryFollowBar
          categories={categories ?? []}
          followedCategoryIds={followedCategoryIds}
          campusId={activeCampusId}
          campusShortName={activeCampusShort}
        />
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3">
        <form action="/requests" method="GET" className="flex flex-col gap-2 sm:flex-row">
          {filters.category && (
            <input type="hidden" name="category" value={filters.category} />
          )}
          {filters.status === "fulfilled" && (
            <input type="hidden" name="status" value="fulfilled" />
          )}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              name="q"
              defaultValue={filters.q ?? ""}
              placeholder="Search student requests (e.g. power bank, textbook, fan)..."
              className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="flex gap-2">
            <select
              name="sort"
              defaultValue={filters.sort ?? "newest"}
              aria-label="Sort requests"
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="newest">Newest</option>
              <option value="needed_soon">Needed Soonest</option>
              <option value="budget_desc">Highest Budget</option>
            </select>
            <Button type="submit">Filter</Button>
          </div>
        </form>

        {/* Status tabs + Category pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <Link
              href={buildUrl({ category: undefined, page: undefined })}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                !filters.category
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary/50 text-foreground hover:bg-secondary"
              )}
            >
              All
            </Link>
            {(categories ?? []).map((cat) => (
              <Link
                key={cat.id}
                href={buildUrl({ category: cat.slug, page: undefined })}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  filters.category === cat.slug
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary/50 text-foreground hover:bg-secondary"
                )}
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-border bg-secondary/40 p-0.5 text-xs">
            <Link
              href={buildUrl({ status: undefined, page: undefined })}
              className={cn(
                "rounded-lg px-2.5 py-1 font-semibold",
                filters.status !== "fulfilled"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              )}
            >
              Open
            </Link>
            <Link
              href={buildUrl({ status: "fulfilled", page: undefined })}
              className={cn(
                "rounded-lg px-2.5 py-1 font-semibold",
                filters.status === "fulfilled"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              )}
            >
              Fulfilled
            </Link>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {results.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-brand-orange">
            <Megaphone className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold">
              No {filters.status === "fulfilled" ? "fulfilled" : "open"} requests here yet
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Need something on campus? Post your budget and deadline so sellers at {activeCampusShort} can pitch their best offers.
            </p>
          </div>
          <Button variant="accent" asChild>
            <Link href="/requests/new">
              <Plus className="h-4 w-4" />
              Post the first Goonu Request
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.items.map((req) => (
              <RequestCard key={req.id} request={req} />
            ))}
          </div>

          {results.totalPages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={results.page <= 1}
                asChild={results.page > 1}
              >
                {results.page > 1 ? (
                  <Link href={buildUrl({ page: String(results.page - 1) })}>
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Link>
                ) : (
                  <span>
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </span>
                )}
              </Button>
              <span className="text-xs font-semibold text-muted-foreground">
                Page {results.page} of {results.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={results.page >= results.totalPages}
                asChild={results.page < results.totalPages}
              >
                {results.page < results.totalPages ? (
                  <Link href={buildUrl({ page: String(results.page + 1) })}>
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <span>
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
