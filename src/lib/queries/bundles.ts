import { createClient } from "@/lib/supabase/server";

export interface BundleListItem {
  id: string;
  short_code: string;
  seller_id: string;
  title: string;
  description: string;
  bundle_price_ngn: number;
  hostel_or_area: string;
  move_out_date: string | null;
  status: string;
  expires_at: string;
  is_demo: boolean;
  created_at: string;
  campus: { id: string; name: string; short_name: string; slug: string } | null;
  seller: {
    id: string;
    username: string | null;
    full_name: string;
    is_verified: boolean;
    rating_avg: number;
    rating_count: number;
  } | null;
  items: {
    id: string;
    title: string;
    individual_price_ngn: number;
    condition: string;
    photo_url: string | null;
    is_sold: boolean;
    position: number;
  }[];
}

export async function getActiveBundles() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bundles")
    .select(
      `
      id, short_code, seller_id, title, description, bundle_price_ngn,
      hostel_or_area, move_out_date, status, expires_at, is_demo, created_at,
      campus:campuses(id, name, short_name, slug),
      seller:profiles!bundles_seller_id_fkey(id, username, full_name, is_verified, rating_avg, rating_count),
      items:bundle_items(id, title, individual_price_ngn, condition, photo_url, is_sold, position)
    `
    )
    .in("status", ["active", "reserved"])
    .order("created_at", { ascending: false })
    .limit(30);

  if (error || !data) return [] as BundleListItem[];

  return (data as unknown as BundleListItem[]).map((b) => ({
    ...b,
    items: [...(b.items ?? [])].sort((a, c) => a.position - c.position),
  }));
}

export async function getBundleDetail(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bundles")
    .select(
      `
      *,
      campus:campuses(id, name, short_name, slug),
      seller:profiles!bundles_seller_id_fkey(
        id, username, full_name, avatar_url, hostel_or_area,
        is_verified, rating_avg, rating_count
      ),
      items:bundle_items(id, title, individual_price_ngn, condition, photo_url, photo_storage_path, is_sold, position)
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;

  const items = Array.isArray(data.items)
    ? [...data.items].sort((a, b) => a.position - b.position)
    : [];

  return { ...data, items };
}
