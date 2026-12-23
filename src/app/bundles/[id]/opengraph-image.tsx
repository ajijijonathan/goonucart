import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils/format";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function BundleOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("bundles")
    .select(
      "title, bundle_price_ngn, hostel_or_area, campus:campuses(short_name), items:bundle_items(id)"
    )
    .eq("id", id)
    .maybeSingle();

  const title = data?.title ?? "Move-out Bundle on goonucart";
  const price = data ? formatNaira(data.bundle_price_ngn) : "";
  const count = Array.isArray(data?.items) ? data.items.length : 0;
  const campus = (data?.campus as { short_name: string } | null)?.short_name ?? "UNIJOS";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0F172A 0%, #1D6FF2 100%)",
          color: "#FFFFFF",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: "36px", fontWeight: 900 }}>goonucart</span>
          <span
            style={{
              background: "rgba(255,255,255,0.18)",
              borderRadius: "999px",
              padding: "10px 26px",
              fontSize: "22px",
              fontWeight: 800,
            }}
          >
            MOVE-OUT BUNDLE • {count} ITEMS • {campus}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span style={{ fontSize: "52px", fontWeight: 900, lineHeight: 1.15 }}>
            {title.length > 72 ? `${title.slice(0, 72)}...` : title}
          </span>
          {price && (
            <span style={{ fontSize: "62px", fontWeight: 900, color: "#93C5FD" }}>
              Bundle: {price}
            </span>
          )}
        </div>

        <span style={{ fontSize: "24px", color: "#E2E8F0", fontWeight: 600 }}>
          Buy the whole set at a discount or grab individual room essentials.
        </span>
      </div>
    ),
    size
  );
}
