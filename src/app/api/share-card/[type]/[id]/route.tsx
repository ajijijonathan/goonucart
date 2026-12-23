import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";
import { formatNaira } from "@/lib/utils/format";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ type: string; id: string }> }
) {
  const { type, id } = await params;
  const supabase = await createClient();
  const siteHost = getSiteUrl().replace(/^https?:\/\//, "");

  let badgeText = "FOR SALE ON CAMPUS";
  let badgeColor = "#1D6FF2";
  let title = "goonucart Item";
  let priceLabel = "₦0";
  let subLabel = "";
  let campusLabel = "UNIJOS";
  let areaLabel = "";
  let photoUrl: string | null = null;
  let shortPath = "";
  let verified = false;

  if (type === "listing") {
    const { data } = await supabase
      .from("listings")
      .select(
        "title, price_ngn, is_negotiable, hostel_or_area, short_code, campus:campuses(short_name), seller:profiles!listings_seller_id_fkey(is_verified), images:listing_images(public_url, position)"
      )
      .eq("id", id)
      .maybeSingle();

    if (!data) return new Response("Listing not found", { status: 404 });

    title = data.title;
    priceLabel = formatNaira(data.price_ngn);
    subLabel = data.is_negotiable ? "Negotiable • Meet on campus" : "Fixed price • Meet on campus";
    campusLabel = (data.campus as { short_name: string } | null)?.short_name ?? "UNIJOS";
    areaLabel = data.hostel_or_area;
    shortPath = `/l/${data.short_code}`;
    verified = Boolean((data.seller as { is_verified: boolean } | null)?.is_verified);
    const imgs = Array.isArray(data.images)
      ? [...data.images].sort((a, b) => a.position - b.position)
      : [];
    photoUrl = imgs[0]?.public_url ?? null;
  } else if (type === "request") {
    const { data } = await supabase
      .from("requests")
      .select(
        "title, budget_ngn, needed_by, hostel_or_area, short_code, campus:campuses(short_name), buyer:profiles!requests_buyer_id_fkey(is_verified)"
      )
      .eq("id", id)
      .maybeSingle();

    if (!data) return new Response("Request not found", { status: 404 });

    badgeText = "GOONU REQUEST • WANTED";
    badgeColor = "#E65120";
    title = data.title;
    priceLabel = `Budget: ${formatNaira(data.budget_ngn)}`;
    subLabel = `Needed by ${new Date(`${data.needed_by}T00:00:00`).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
    })} • Send your offer!`;
    campusLabel = (data.campus as { short_name: string } | null)?.short_name ?? "UNIJOS";
    areaLabel = data.hostel_or_area;
    shortPath = `/r/${data.short_code}`;
    verified = Boolean((data.buyer as { is_verified: boolean } | null)?.is_verified);
  } else if (type === "bundle") {
    const { data } = await supabase
      .from("bundles")
      .select(
        "title, bundle_price_ngn, hostel_or_area, short_code, campus:campuses(short_name), seller:profiles!bundles_seller_id_fkey(is_verified), items:bundle_items(title, photo_url, individual_price_ngn, position)"
      )
      .eq("id", id)
      .maybeSingle();

    if (!data) return new Response("Bundle not found", { status: 404 });

    const items = Array.isArray(data.items)
      ? [...data.items].sort((a, b) => a.position - b.position)
      : [];
    const indivSum = items.reduce((s, it) => s + it.individual_price_ngn, 0);

    badgeText = `MOVE-OUT BUNDLE • ${items.length} ITEMS`;
    badgeColor = "#1D6FF2";
    title = data.title;
    priceLabel = formatNaira(data.bundle_price_ngn);
    subLabel =
      indivSum > data.bundle_price_ngn
        ? `Worth ${formatNaira(indivSum)} separately — Save ${formatNaira(indivSum - data.bundle_price_ngn)}!`
        : `${items.length} campus room essentials included`;
    campusLabel = (data.campus as { short_name: string } | null)?.short_name ?? "UNIJOS";
    areaLabel = data.hostel_or_area;
    shortPath = `/b/${data.short_code}`;
    verified = Boolean((data.seller as { is_verified: boolean } | null)?.is_verified);
    photoUrl = items.find((i) => i.photo_url)?.photo_url ?? null;
  } else {
    return new Response("Unsupported card type", { status: 400 });
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "1080px",
          height: "1920px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(160deg, #0F172A 0%, #172554 55%, #1D6FF2 100%)",
          padding: "72px",
          fontFamily: "sans-serif",
          color: "#FFFFFF",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "52px", fontWeight: 900, letterSpacing: "-1px" }}>
              goonucart
            </span>
            <span style={{ fontSize: "24px", color: "#CBD5E1" }}>
              campus marketplace
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: "rgba(255,255,255,0.14)",
              borderRadius: "999px",
              padding: "16px 32px",
              fontSize: "28px",
              fontWeight: 800,
            }}
          >
            {campusLabel}
          </div>
        </div>

        {/* Center showcase card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            background: "#FAF9F6",
            color: "#0F172A",
            borderRadius: "48px",
            padding: "48px",
            gap: "32px",
            boxShadow: "0 30px 70px rgba(0,0,0,0.35)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div
              style={{
                display: "flex",
                background: badgeColor,
                color: "#FFFFFF",
                borderRadius: "999px",
                padding: "14px 28px",
                fontSize: "24px",
                fontWeight: 800,
                letterSpacing: "1px",
              }}
            >
              {badgeText}
            </div>
            {verified && (
              <div
                style={{
                  display: "flex",
                  background: "#DBEAFE",
                  color: "#1D4ED8",
                  borderRadius: "999px",
                  padding: "12px 24px",
                  fontSize: "24px",
                  fontWeight: 800,
                }}
              >
                Verified Student
              </div>
            )}
          </div>

          {photoUrl ? (
            <div
              style={{
                display: "flex",
                width: "100%",
                height: "680px",
                borderRadius: "32px",
                overflow: "hidden",
                background: "#E2E8F0",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl}
                alt={title}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                height: "460px",
                borderRadius: "32px",
                background: "linear-gradient(135deg, #EFF6FF 0%, #FFF1EB 100%)",
                padding: "40px",
                textAlign: "center",
              }}
            >
              <span style={{ fontSize: "96px", fontWeight: 900, color: badgeColor }}>
                g
              </span>
              <span style={{ fontSize: "34px", fontWeight: 800, color: "#0F172A", marginTop: "12px" }}>
                Trade Runs Both Ways on Campus
              </span>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <span
              style={{
                fontSize: "52px",
                fontWeight: 900,
                lineHeight: 1.15,
                color: "#0F172A",
              }}
            >
              {title.length > 72 ? `${title.slice(0, 72)}...` : title}
            </span>

            <span
              style={{
                fontSize: "68px",
                fontWeight: 900,
                color: "#1D6FF2",
                marginTop: "6px",
              }}
            >
              {priceLabel}
            </span>

            {subLabel && (
              <span style={{ fontSize: "30px", fontWeight: 600, color: "#475569" }}>
                {subLabel}
              </span>
            )}

            {areaLabel && (
              <span style={{ fontSize: "28px", fontWeight: 700, color: "#E65120" }}>
                Pickup: {areaLabel}, {campusLabel}
              </span>
            )}
          </div>
        </div>

        {/* Bottom short link CTA */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
            background: "rgba(255,255,255,0.12)",
            borderRadius: "32px",
            padding: "32px 40px",
          }}
        >
          <span style={{ fontSize: "26px", color: "#E2E8F0", fontWeight: 600 }}>
            View &amp; chat on WhatsApp at:
          </span>
          <span style={{ fontSize: "40px", fontWeight: 900, color: "#FFFFFF" }}>
            {siteHost}
            {shortPath}
          </span>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    }
  );
}
