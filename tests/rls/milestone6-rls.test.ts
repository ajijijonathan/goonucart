import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import type { Database } from "@/lib/types/database";

config({ path: ".env.local" });

if (typeof globalThis.WebSocket === "undefined") {
  (globalThis as unknown as { WebSocket: unknown }).WebSocket = class DummyWebSocket {};
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

describe.skipIf(!supabaseUrl || !supabaseKey)("Milestone 6 Move-out Bundles RLS", () => {
  const anon = createClient<Database>(supabaseUrl!, supabaseKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  it("allows anon to read active bundles and bundle_items while blocking inserts", async () => {
    const [{ data, error: readErr }, { error: insertErr }] = await Promise.all([
      anon
        .from("bundles")
        .select("id, title, bundle_price_ngn, items:bundle_items(id, title, individual_price_ngn)")
        .eq("status", "active")
        .limit(5),
      anon.from("bundles").insert({
        short_code: "anonbnd",
        seller_id: "00000000-0000-0000-0000-000000000000",
        campus_id: "00000000-0000-0000-0000-000000000000",
        title: "Unauthorized bundle",
        description: "Should fail RLS check",
        bundle_price_ngn: 20000,
      }),
    ]);

    expect(readErr).toBeNull();
    expect(Array.isArray(data)).toBe(true);
    expect(insertErr).not.toBeNull();
  });
});
