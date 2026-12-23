import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Scheduled daily job (Vercel Schedules) to mark 30-day expired listings
 * and notify sellers with a one-tap renew link.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY not configured" },
      { status: 503 }
    );
  }

  const nowIso = new Date().toISOString();

  // 1. Find active listings past 30-day expires_at
  const { data: expiredListings, error: fetchErr } = await admin
    .from("listings")
    .select("id, seller_id, title")
    .eq("status", "active")
    .lte("expires_at", nowIso)
    .limit(500);

  if (fetchErr) {
    return NextResponse.json({ error: fetchErr.message }, { status: 500 });
  }

  if (expiredListings && expiredListings.length > 0) {
    const ids = expiredListings.map((l) => l.id);
    await admin.from("listings").update({ status: "expired" }).in("id", ids);

    await admin.from("notifications").insert(
      expiredListings.map((l) => ({
        user_id: l.seller_id,
        type: "listing_expiring",
        title: "Listing expired after 30 days",
        body: `"${l.title.slice(0, 60)}" has expired. Renew it in one tap from your profile if it's still available.`,
        href: `/listings/${l.id}`,
        metadata: { listing_id: l.id },
      }))
    );
  }

  // 2. Also expire past-due open requests
  const todayDate = nowIso.slice(0, 10);
  const { data: expiredRequests } = await admin
    .from("requests")
    .update({ status: "expired" })
    .eq("status", "open")
    .lt("needed_by", todayDate)
    .select("id");

  return NextResponse.json({
    ok: true,
    expiredListingsCount: expiredListings?.length ?? 0,
    expiredRequestsCount: expiredRequests?.length ?? 0,
    ranAt: nowIso,
  });
}
