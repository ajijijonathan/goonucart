import { createClient } from "@/lib/supabase/server";

export interface DealListItem {
  id: string;
  seller_id: string;
  buyer_id: string;
  listing_id: string | null;
  request_id: string | null;
  bundle_id: string | null;
  item_title: string;
  agreed_price_ngn: number;
  verify_attempts: number;
  status: string;
  expires_at: string;
  completed_at: string | null;
  created_at: string;
  seller: {
    id: string;
    username: string | null;
    full_name: string;
    is_verified: boolean;
  } | null;
  buyer: {
    id: string;
    username: string | null;
    full_name: string;
    is_verified: boolean;
  } | null;
}

export async function getUserDeals(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("deals")
    .select(
      `
      id, seller_id, buyer_id, listing_id, request_id, bundle_id,
      item_title, agreed_price_ngn, verify_attempts, status,
      expires_at, completed_at, created_at,
      seller:profiles!deals_seller_id_fkey(id, username, full_name, is_verified),
      buyer:profiles!deals_buyer_id_fkey(id, username, full_name, is_verified)
    `
    )
    .or(`seller_id.eq.${userId},buyer_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []) as unknown as DealListItem[];
}

export async function getDealDetail(dealId: string, userId: string) {
  const supabase = await createClient();

  const [{ data: deal }, { data: secret }, { data: ratings }] = await Promise.all([
    supabase
      .from("deals")
      .select(
        `
        id, seller_id, buyer_id, listing_id, request_id, offer_id, bundle_id,
        item_title, agreed_price_ngn, verify_attempts, status,
        expires_at, completed_at, created_at,
        seller:profiles!deals_seller_id_fkey(id, username, full_name, avatar_url, is_verified, rating_avg, rating_count),
        buyer:profiles!deals_buyer_id_fkey(id, username, full_name, avatar_url, is_verified, rating_avg, rating_count)
      `
      )
      .eq("id", dealId)
      .maybeSingle(),
    // RLS guarantees ONLY the buyer gets a row here; sellers always get null
    supabase
      .from("deal_secrets")
      .select("plain_code")
      .eq("deal_id", dealId)
      .eq("buyer_id", userId)
      .maybeSingle(),
    supabase
      .from("ratings")
      .select(
        "id, rater_id, ratee_id, score, comment, created_at, rater:profiles!ratings_rater_id_fkey(full_name, username)"
      )
      .eq("deal_id", dealId)
      .order("created_at", { ascending: true }),
  ]);

  if (!deal) return null;

  return {
    deal,
    buyerPlainCode: secret?.plain_code ?? null,
    ratings: ratings ?? [],
  };
}

export async function getUserNotifications(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(60);

  return data ?? [];
}
