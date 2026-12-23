import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils/format";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ListingOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("listings")
    .select(
      "title, price_ngn, hostel_or_area, campus:campuses(short_name), images:listing_images(public_url, position)"
    )
    .eq("id", id)
    .maybeSingle();

  const title = data?.title ?? "Campus Listing on goonucart";
  const price = data ? formatNaira(data.price_ngn) : "";
  const campus = (data?.campus as { short_name: string } | null)?.short_name ?? "UNIJOS";
  const area = data?.hostel_or_area ?? "";
  const imgs = Array.isArray(data?.images)
    ? [...data.images].sort((a, b) => a.position - b.position)
    : [];
  const cover = imgs[0]?.public_url ?? null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          background: "#FAF9F6",
          fontFamily: "sans-serif",
          color: "#0F172A",
          padding: "48px",
          gap: "40px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <span style={{ fontSize: "34px", fontWeight: 900, color: "#1D6FF2" }}>
              goonucart
            </span>
            <span
              style={{
                background: "#EEF3FB",
                color: "#1D6FF2",
                borderRadius: "999px",
                padding: "8px 20px",
                fontSize: "20px",
                fontWeight: 800,
              }}
            >
              {campus}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <span style={{ fontSize: "48px", fontWeight: 900, lineHeight: 1.15 }}>
              {title.length > 64 ? `${title.slice(0, 64)}...` : title}
            </span>
            {price && (
              <span style={{ fontSize: "62px", fontWeight: 900, color: "#1D6FF2" }}>
                {price}
              </span>
            )}
          </div>

          <span style={{ fontSize: "24px", fontWeight: 700, color: "#E65120" }}>
            {area ? `${area} • ` : ""}Campus Marketplace
          </span>
        </div>

        {cover && (
          <div
            style={{
              display: "flex",
              width: "460px",
              height: "534px",
              borderRadius: "32px",
              overflow: "hidden",
              background: "#E2E8F0",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cover}
              alt={title}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
        )}
      </div>
    ),
    size
  );
}
