"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import {
  CONDITION_LABELS,
  LISTING_CONDITIONS,
  type ListingSearchFilters,
} from "@/lib/validators/listing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";

interface BrowseFiltersProps {
  categories: { id: string; name: string; slug: string }[];
  campuses: { id: string; name: string; short_name: string; slug: string }[];
  filters: ListingSearchFilters;
}

export function BrowseFilters({ categories, campuses, filters }: BrowseFiltersProps) {
  const router = useRouter();
  const [showMore, setShowMore] = React.useState(
    Boolean(
      filters.minPrice ||
        filters.maxPrice ||
        filters.condition ||
        filters.verifiedOnly ||
        filters.negotiableOnly
    )
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const params = new URLSearchParams();

    const setIf = (key: string, val: FormDataEntryValue | null) => {
      if (typeof val === "string" && val.trim()) {
        params.set(key, val.trim());
      }
    };

    setIf("q", fd.get("q"));
    setIf("category", fd.get("category"));
    setIf("campus", fd.get("campus"));
    setIf("min", fd.get("min"));
    setIf("max", fd.get("max"));
    setIf("condition", fd.get("condition"));
    setIf("sort", fd.get("sort"));
    if (fd.get("verified") === "on") params.set("verified", "1");
    if (fd.get("negotiable") === "on") params.set("negotiable", "1");

    const qs = params.toString();
    router.push(qs ? `/browse?${qs}` : "/browse");
  }

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.category ||
      filters.campus ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.condition ||
      filters.verifiedOnly ||
      filters.negotiableOnly ||
      (filters.sort && filters.sort !== "newest")
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3"
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            defaultValue={filters.q ?? ""}
            placeholder="Search items, textbooks, hostel..."
            className="pl-10"
          />
        </div>

        <div className="flex gap-2">
          <select
            name="sort"
            defaultValue={filters.sort ?? "newest"}
            aria-label="Sort listings"
            className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setShowMore((s) => !s)}
            aria-label="Toggle filters"
            className={cn(showMore && "border-primary text-primary")}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>

          <Button type="submit">Apply</Button>
        </div>
      </div>

      {/* Category pill bar */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <input type="hidden" name="category" value={filters.category ?? ""} />
        <button
          type="button"
          onClick={() => {
            const p = new URLSearchParams(window.location.search);
            p.delete("category");
            p.delete("page");
            router.push(p.toString() ? `/browse?${p.toString()}` : "/browse");
          }}
          className={cn(
            "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
            !filters.category
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-secondary/50 text-foreground hover:bg-secondary"
          )}
        >
          All Categories
        </button>
        {categories.map((cat) => {
          const active = filters.category === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                const p = new URLSearchParams(window.location.search);
                p.set("category", cat.slug);
                p.delete("page");
                router.push(`/browse?${p.toString()}`);
              }}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary/50 text-foreground hover:bg-secondary"
              )}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {showMore && (
        <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Min Price (₦)</label>
            <Input
              name="min"
              type="number"
              inputMode="numeric"
              min={0}
              defaultValue={filters.minPrice ?? ""}
              placeholder="0"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Max Price (₦)</label>
            <Input
              name="max"
              type="number"
              inputMode="numeric"
              min={0}
              defaultValue={filters.maxPrice ?? ""}
              placeholder="200000"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Condition</label>
            <select
              name="condition"
              defaultValue={filters.condition ?? ""}
              className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Any condition</option>
              {LISTING_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {CONDITION_LABELS[cond]}
                </option>
              ))}
            </select>
          </div>

          {campuses.length > 1 && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Campus</label>
              <select
                name="campus"
                defaultValue={filters.campus ?? ""}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="">All campuses</option>
                {campuses.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.short_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
              <input
                type="checkbox"
                name="verified"
                defaultChecked={filters.verifiedOnly}
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <BadgeCheck className="h-4 w-4 text-primary" />
              Verified students only
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
              <input
                type="checkbox"
                name="negotiable"
                defaultChecked={filters.negotiableOnly}
                className="h-4 w-4 rounded border-input accent-primary"
              />
              Negotiable only
            </label>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => router.push("/browse")}
                className="ml-auto text-muted-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filters
              </Button>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
