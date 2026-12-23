import type { Metadata } from "next";
import { MapPin, Tag } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security/auth-guards";
import {
  toggleCampusActiveAction,
  toggleCategoryActiveAction,
} from "@/actions/admin";
import {
  AddCampusForm,
  AddCategoryForm,
} from "@/components/admin/taxonomy-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Campuses & Categories — Admin",
};

export default async function AdminTaxonomyPage() {
  const { profile } = await requireAdmin();
  const isFullAdmin = profile.role === "admin";
  const supabase = await createClient();

  const [{ data: campuses }, { data: categories }] = await Promise.all([
    supabase.from("campuses").select("*").order("created_at", { ascending: true }),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
  ]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Campuses */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-brand-orange" />
            Campuses ({campuses?.length ?? 0})
          </CardTitle>
          <CardDescription>
            Launch new Nigerian campuses with hostels/areas directly — zero code changes needed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="divide-y divide-border">
            {(campuses ?? []).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold truncate">
                      {c.name} ({c.short_name})
                    </p>
                    <Badge variant={c.is_active ? "success" : "secondary"}>
                      {c.is_active ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {c.city}, {c.state} • {c.areas.length} hostels/areas
                  </p>
                </div>

                {isFullAdmin && (
                  <form action={toggleCampusActiveAction}>
                    <input type="hidden" name="campusId" value={c.id} />
                    <input type="hidden" name="nextActive" value={String(!c.is_active)} />
                    <Button type="submit" size="sm" variant="outline" className="h-8">
                      {c.is_active ? "Pause" : "Activate"}
                    </Button>
                  </form>
                )}
              </div>
            ))}
          </div>

          {isFullAdmin && (
            <div className="border-t border-border pt-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Add New Campus
              </p>
              <AddCampusForm />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Categories */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-primary" />
            Categories ({categories?.length ?? 0})
          </CardTitle>
          <CardDescription>
            Marketplace categories across listings and Goonu Requests.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="divide-y divide-border">
            {(categories ?? []).map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold truncate">{cat.name}</p>
                    <Badge variant={cat.is_active ? "success" : "secondary"}>
                      {cat.is_active ? "Active" : "Hidden"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    /{cat.slug} • Order {cat.sort_order}
                  </p>
                </div>

                {isFullAdmin && (
                  <form action={toggleCategoryActiveAction}>
                    <input type="hidden" name="categoryId" value={cat.id} />
                    <input type="hidden" name="nextActive" value={String(!cat.is_active)} />
                    <Button type="submit" size="sm" variant="outline" className="h-8">
                      {cat.is_active ? "Hide" : "Show"}
                    </Button>
                  </form>
                )}
              </div>
            ))}
          </div>

          {isFullAdmin && (
            <div className="border-t border-border pt-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Add New Category
              </p>
              <AddCategoryForm />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
