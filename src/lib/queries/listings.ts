import { createClient } from "@/lib/supabase/server";
import type { ListingSearchFilters } from "@/lib/validators/listing";

export interface ListingCardItem {
  id: string;
  short_code: string;
  title: string;
  price_ngn: number;
  is_negotiable: boolean;
  condition: string;
  hostel_or_area: string;
  status: string;
  expires_at: string;
  boosted_until: string | null;
  is_demo: boolean;
  created_at: string;
  seller_id: string;
  category: { id: string; name: string; slug: string } | null;
  campus: { id: string; name: string; short_name: string; slug: string } | null;
  seller: {
    id: string;
    username: string | null;
    full_name: string;
    is_verified: boolean;
    rating_avg: number;
    rating_count: number;
  } | null;
  images: { id: string; public_url: string; storage_path: string; position: number }[];
}

const LISTING_CARD_SELECT = `
  id,
  short_code,
  title,
  price_ngn,
  is_negotiable,
  condition,
  hostel_or_area,
  status,
  expires_at,
  boosted_until,
  is_demo,
  created_at,
  seller_id,
  category:categories(id, name, slug),
  campus:campuses(id, name, short_name, slug),
  seller:profiles!listings_seller_id_fkey(id, username, full_name, is_verified, rating_avg, rating_count),
  images:listing_images(id, public_url, storage_path, position)
`;

function normalizeListingImages<T extends { images?: { position: number }[] | null }>(
  row: T
): T {
  if (Array.isArray(row.images)) {
    row.images.sort((a, b) => a.position - b.position);
  }
  return row;
}

export async function searchListings(filters: ListingSearchFilters = {}) {
  const supabase = await createClient();
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 16;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  // Use inner join on profiles when verifiedOnly is active so Postgres filters properly
  const selectClause = filters.verifiedOnly
    ? LISTING_CARD_SELECT.replace(
        "seller:profiles!listings_seller_id_fkey(",
        "seller:profiles!listings_seller_id_fkey!inner("
      )
    : LISTING_CARD_SELECT;

  let query = supabase
    .from("listings")
    .select(selectClause, { count: "exact" })
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString());

  if (filters.campus) {
    const { data: campusRow } = await supabase
      .from("campuses")
      .select("id")
      .eq("slug", filters.campus)
      .maybeSingle();
    if (campusRow) {
      query = query.eq("campus_id", campusRow.id);
    }
  }

  if (filters.category) {
    const { data: catRow } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", filters.category)
      .maybeSingle();
    if (catRow) {
      query = query.eq("category_id", catRow.id);
    } else {
      return { items: [] as ListingCardItem[], total: 0, page, pageSize, totalPages: 0 };
    }
  }

  if (filters.q) {
    const safeQ = filters.q.replace(/[%_,()]/g, " ").trim();
    if (safeQ) {
      query = query.or(
        `title.ilike.%${safeQ}%,description.ilike.%${safeQ}%,hostel_or_area.ilike.%${safeQ}%`
      );
    }
  }

  if (typeof filters.minPrice === "number") {
    query = query.gte("price_ngn", filters.minPrice);
  }

  if (typeof filters.maxPrice === "number") {
    query = query.lte("price_ngn", filters.maxPrice);
  }

  if (filters.condition) {
    query = query.eq("condition", filters.condition);
  }

  if (filters.negotiableOnly) {
    query = query.eq("is_negotiable", true);
  }

  if (filters.verifiedOnly) {
    query = query.eq("seller.is_verified", true);
  }

  // Always prioritize currently boosted listings, then user-chosen sort
  if (filters.sort === "price_asc") {
    query = query.order("price_ngn", { ascending: true }).order("created_at", { ascending: false });
  } else if (filters.sort === "price_desc") {
    query = query.order("price_ngn", { ascending: false }).order("created_at", { ascending: false });
  } else {
    query = query
      .order("boosted_until", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
  }

  const { data, count, error } = await query.range(from, to);

  if (error) {
    console.error("searchListings error:", error.message);
    return { items: [] as ListingCardItem[], total: 0, page, pageSize, totalPages: 0 };
  }

  const items = ((data ?? []) as unknown as ListingCardItem[]).map(normalizeListingImages);
  const total = count ?? items.length;
  const totalPages = Math.ceil(total / pageSize);

  return { items, total, page, pageSize, totalPages };
}

export async function getListingDetail(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select(
      `
      *,
      category:categories(id, name, slug),
      campus:campuses(id, name, short_name, slug),
      seller:profiles!listings_seller_id_fkey(
        id, username, full_name, avatar_url, hostel_or_area, bio,
        is_verified, rating_avg, rating_count, created_at
      ),
      images:listing_images(id, public_url, storage_path, position)
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;

  const images = Array.isArray(data.images)
    ? [...data.images].sort((a, b) => a.position - b.position)
    : [];

  return {
    ...data,
    images,
  };
}

export async function getSellerActiveListings(sellerId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select(LISTING_CARD_SELECT)
    .eq("seller_id", sellerId)
    .in("status", ["active", "reserved"])
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(40);

  return ((data ?? []) as unknown as ListingCardItem[]).map(normalizeListingImages);
}

export async function getUserOwnListings(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select(LISTING_CARD_SELECT)
    .eq("seller_id", userId)
    .neq("status", "deleted")
    .order("created_at", { ascending: false })
    .limit(50);

  return ((data ?? []) as unknown as ListingCardItem[]).map(normalizeListingImages);
}
