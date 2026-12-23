import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${siteUrl}/browse`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${siteUrl}/requests`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${siteUrl}/bundles`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${siteUrl}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  try {
    const supabase = await createClient();
    const [{ data: listings }, { data: requests }, { data: bundles }, { data: sellers }] =
      await Promise.all([
        supabase
          .from("listings")
          .select("id, updated_at")
          .eq("status", "active")
          .gt("expires_at", now.toISOString())
          .order("updated_at", { ascending: false })
          .limit(200),
        supabase
          .from("requests")
          .select("id, updated_at")
          .eq("status", "open")
          .order("updated_at", { ascending: false })
          .limit(200),
        supabase
          .from("bundles")
          .select("id, updated_at")
          .eq("status", "active")
          .order("updated_at", { ascending: false })
          .limit(100),
        supabase
          .from("profiles")
          .select("username, updated_at")
          .not("username", "is", null)
          .eq("is_banned", false)
          .limit(200),
      ]);

    const dynamicRoutes: MetadataRoute.Sitemap = [
      ...(listings ?? []).map((l) => ({
        url: `${siteUrl}/listings/${l.id}`,
        lastModified: new Date(l.updated_at),
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
      ...(requests ?? []).map((r) => ({
        url: `${siteUrl}/requests/${r.id}`,
        lastModified: new Date(r.updated_at),
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
      ...(bundles ?? []).map((b) => ({
        url: `${siteUrl}/bundles/${b.id}`,
        lastModified: new Date(b.updated_at),
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
      ...(sellers ?? [])
        .filter((s) => Boolean(s.username))
        .map((s) => ({
          url: `${siteUrl}/s/${s.username}`,
          lastModified: new Date(s.updated_at),
          changeFrequency: "weekly" as const,
          priority: 0.6,
        })),
    ];

    return [...staticRoutes, ...dynamicRoutes];
  } catch {
    return staticRoutes;
  }
}
