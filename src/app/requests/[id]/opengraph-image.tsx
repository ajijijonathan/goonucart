import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils/format";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function RequestOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("requests")
    .select("title, budget_ngn, hostel_or_area, campus:campuses(short_name)")
    .eq("id", id)
    .maybeSingle();

  const title = data?.title ?? "Goonu Request on Campus";
  const budget = data ? formatNaira(data.budget_ngn) : "";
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
          background: "linear-gradient(135deg, #0F172A 0%, #1E3A8A 65%, #E65120 100%)",
          color: "#FFFFFF",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: "36px", fontWeight: 900 }}>goonucart</span>
          <span
            style={{
              background: "#E65120",
              borderRadius: "999px",
              padding: "10px 26px",
              fontSize: "22px",
              fontWeight: 800,
            }}
          >
            GOONU REQUEST • {campus}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span style={{ fontSize: "54px", fontWeight: 900, lineHeight: 1.15 }}>
            {title.length > 72 ? `${title.slice(0, 72)}...` : title}
          </span>
          {budget && (
            <span style={{ fontSize: "58px", fontWeight: 900, color: "#FDBA74" }}>
              Budget: {budget}
            </span>
          )}
        </div>

        <span style={{ fontSize: "26px", color: "#E2E8F0", fontWeight: 600 }}>
          Have this item on campus? Send an offer on goonucart!
        </span>
      </div>
    ),
    size
  );
}
