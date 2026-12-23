import { createClient } from "@/lib/supabase/server";
import type { RequestSearchFilters } from "@/lib/validators/request";

export interface RequestCardItem {
  id: string;
  short_code: string;
  buyer_id: string;
  title: string;
  description: string;
  budget_ngn: number;
  needed_by: string;
  hostel_or_area: string;
  status: string;
  offer_count: number;
  is_demo: boolean;
  created_at: string;
  category: { id: string; name: string; slug: string } | null;
  campus: { id: string; name: string; short_name: string; slug: string } | null;
  buyer: {
    id: string;
    username: string | null;
    full_name: string;
    is_verified: boolean;
  } | null;
}

const REQUEST_CARD_SELECT = `
  id,
  short_code,
  buyer_id,
  title,
  description,
  budget_ngn,
  needed_by,
  hostel_or_area,
  status,
  offer_count,
  is_demo,
  created_at,
  category:categories(id, name, slug),
  campus:campuses(id, name, short_name, slug),
  buyer:profiles!requests_buyer_id_fkey(id, username, full_name, is_verified)
`;

export async function searchRequests(filters: RequestSearchFilters = {}) {
  const supabase = await createClient();
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 16;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("requests")
    .select(REQUEST_CARD_SELECT, { count: "exact" })
    .eq("status", filters.status ?? "open");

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
      return { items: [] as RequestCardItem[], total: 0, page, pageSize, totalPages: 0 };
    }
  }

  if (filters.q) {
    const safeQ = filters.q.replace(/[%_,()]/g, " ").trim();
    if (safeQ) {
      query = query.or(`title.ilike.%${safeQ}%,description.ilike.%${safeQ}%`);
    }
  }

  if (filters.sort === "budget_desc") {
    query = query.order("budget_ngn", { ascending: false }).order("created_at", { ascending: false });
  } else if (filters.sort === "needed_soon") {
    query = query.order("needed_by", { ascending: true }).order("created_at", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data, count, error } = await query.range(from, to);

  if (error) {
    console.error("searchRequests error:", error.message);
    return { items: [] as RequestCardItem[], total: 0, page, pageSize, totalPages: 0 };
  }

  const items = (data ?? []) as unknown as RequestCardItem[];
  const total = count ?? items.length;
  const totalPages = Math.ceil(total / pageSize);

  return { items, total, page, pageSize, totalPages };
}

export async function getRequestDetail(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .select(
      `
      *,
      category:categories(id, name, slug),
      campus:campuses(id, name, short_name, slug),
      buyer:profiles!requests_buyer_id_fkey(
        id, username, full_name, avatar_url, hostel_or_area,
        is_verified, rating_avg, rating_count
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return data;
}

export interface RequestOfferItem {
  id: string;
  request_id: string;
  seller_id: string;
  listing_id: string | null;
  price_ngn: number;
  message: string;
  photo_url: string | null;
  status: string;
  created_at: string;
  seller: {
    id: string;
    username: string | null;
    full_name: string;
    avatar_url: string | null;
    hostel_or_area: string;
    is_verified: boolean;
    rating_avg: number;
    rating_count: number;
  } | null;
  listing: {
    id: string;
    title: string;
    price_ngn: number;
    condition: string;
    images: { public_url: string; position: number }[];
  } | null;
}

export async function getOffersForRequest(requestId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("request_offers")
    .select(
      `
      id, request_id, seller_id, listing_id, price_ngn, message, photo_url, status, created_at,
      seller:profiles!request_offers_seller_id_fkey(
        id, username, full_name, avatar_url, hostel_or_area, is_verified, rating_avg, rating_count
      ),
      listing:listings!request_offers_listing_id_fkey(
        id, title, price_ngn, condition,
        images:listing_images(public_url, position)
      )
    `
    )
    .eq("request_id", requestId)
    .neq("status", "withdrawn")
    .order("price_ngn", { ascending: true })
    .order("created_at", { ascending: true });

  if (error || !data) return [] as RequestOfferItem[];
  return data as unknown as RequestOfferItem[];
}

export async function getUserFollowedCategoryIds(userId: string, campusId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("category_follows")
    .select("category_id")
    .eq("user_id", userId)
    .eq("campus_id", campusId);

  return (data ?? []).map((r) => r.category_id);
}

export async function getUserOwnRequests(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("requests")
    .select(REQUEST_CARD_SELECT)
    .eq("buyer_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  return (data ?? []) as unknown as RequestCardItem[];
}
