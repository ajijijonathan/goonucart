import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function SellerOpenGraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("profiles")
    .select("full_name, username, is_verified, rating_avg, rating_count, campus:campuses(short_name)")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  const name = data?.full_name ?? `@${username}`;
  const campus = (data?.campus as { short_name: string } | null)?.short_name ?? "UNIJOS";
  const ratingText =
    data && data.rating_count > 0
      ? `${Number(data.rating_avg).toFixed(1)} ★ (${data.rating_count} reviews)`
      : "Campus Seller";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#FAF9F6",
          color: "#0F172A",
          padding: "60px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: "38px", fontWeight: 900, color: "#1D6FF2" }}>
            goonucart
          </span>
          <span
            style={{
              background: "#EEF3FB",
              color: "#1D6FF2",
              borderRadius: "999px",
              padding: "10px 26px",
              fontSize: "22px",
              fontWeight: 800,
            }}
          >
            {campus} SHOP
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <span style={{ fontSize: "62px", fontWeight: 900 }}>{name}</span>
          <span style={{ fontSize: "32px", color: "#475569", fontWeight: 700 }}>
            @{username} • {ratingText}
            {data?.is_verified ? " • Verified Student" : ""}
          </span>
        </div>

        <span style={{ fontSize: "26px", color: "#E65120", fontWeight: 700 }}>
          Browse active listings &amp; verified reviews on goonucart
        </span>
      </div>
    ),
    size
  );
}
