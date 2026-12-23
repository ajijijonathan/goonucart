import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/supabase/env";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/browse", "/listings/", "/requests", "/bundles", "/s/", "/privacy", "/terms"],
        disallow: ["/admin", "/api", "/auth", "/onboarding", "/profile", "/deals", "/alerts"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
