import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Megaphone, Plus, SearchX } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { searchListings } from "@/lib/queries/listings";
import { parseListingSearchParams } from "@/lib/validators/listing";
import { BrowseFilters } from "@/components/listings/browse-filters";
import { ListingCard } from "@/components/listings/listing-card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Browse Campus Listings",
  description: "Search and filter student listings across gadgets, books, fashion, food, services & more.",
};

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const filters = parseListingSearchParams(rawParams);

  const supabase = await createClient();
  const [{ data: categories }, { data: campuses }, results] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("campuses")
      .select("id, name, short_name, slug")
      .eq("is_active", true)
      .order("name"),
    searchListings(filters),
  ]);

  const buildPageHref = (nextPage: number) => {
    const p = new URLSearchParams();
    if (filters.q) p.set("q", filters.q);
    if (filters.category) p.set("category", filters.category);
    if (filters.campus) p.set("campus", filters.campus);
    if (typeof filters.minPrice === "number") p.set("min", String(filters.minPrice));
    if (typeof filters.maxPrice === "number") p.set("max", String(filters.maxPrice));
    if (filters.condition) p.set("condition", filters.condition);
    if (filters.verifiedOnly) p.set("verified", "1");
    if (filters.negotiableOnly) p.set("negotiable", "1");
    if (filters.sort && filters.sort !== "newest") p.set("sort", filters.sort);
    if (nextPage > 1) p.set("page", String(nextPage));
    const qs = p.toString();
    return qs ? `/browse?${qs}` : "/browse";
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Browse Campus Listings</h1>
          <p className="text-sm text-muted-foreground">
            {results.total === 0
              ? "No matching active items yet"
              : `Showing ${results.items.length} of ${results.total} active ${results.total === 1 ? "item" : "items"}`}
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/listings/new">
            <Plus className="h-4 w-4" />
            Sell an item
          </Link>
        </Button>
      </div>

      <BrowseFilters
        categories={categories ?? []}
        campuses={campuses ?? []}
        filters={filters}
      />

      {results.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
            <SearchX className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold">No items match your search</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Remember, trade runs both ways on goonucart! Post a Goonu Request with your budget and let campus sellers message you.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <Button asChild>
              <Link href="/requests/new">
                <Megaphone className="h-4 w-4" />
                Post a Goonu Request
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/listings/new">Sell an item</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
            {results.items.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>

          {results.totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-center gap-3 pt-4"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={results.page <= 1}
                asChild={results.page > 1}
              >
                {results.page > 1 ? (
                  <Link href={buildPageHref(results.page - 1)}>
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
                  <Link href={buildPageHref(results.page + 1)}>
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
