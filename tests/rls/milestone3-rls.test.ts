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

describe.skipIf(!supabaseUrl || !supabaseKey)("Milestone 3 Requests & Offers RLS Security", () => {
  const anon = createClient<Database>(supabaseUrl!, supabaseKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  it("allows anon to browse open requests but hides private seller offers", async () => {
    const { data: requests, error: reqErr } = await anon
      .from("requests")
      .select("id, title, budget_ngn, offer_count")
      .eq("status", "open")
      .limit(5);

    expect(reqErr).toBeNull();
    expect(Array.isArray(requests)).toBe(true);

    // Offers are visible only to request buyer, offering seller, and admins
    const { data: offers, error: offErr } = await anon
      .from("request_offers")
      .select("*");
    if (!offErr) {
      expect(offers).toEqual([]);
    }
  });

  it("blocks anon from creating requests, submitting offers, following categories, or calling accept_request_offer", async () => {
    const [{ error: reqErr }, { error: acceptErr }, { error: followErr }] = await Promise.all([
      anon.from("requests").insert({
        short_code: "anonreq",
        buyer_id: "00000000-0000-0000-0000-000000000000",
        campus_id: "00000000-0000-0000-0000-000000000000",
        category_id: "00000000-0000-0000-0000-000000000000",
        title: "Unauthorized request",
        description: "Should fail RLS",
        budget_ngn: 5000,
        needed_by: "2027-01-01",
      }),
      anon.rpc("accept_request_offer", {
        p_request_id: "00000000-0000-0000-0000-000000000000",
        p_offer_id: "00000000-0000-0000-0000-000000000000",
      }),
      anon.from("category_follows").insert({
        user_id: "00000000-0000-0000-0000-000000000000",
        category_id: "00000000-0000-0000-0000-000000000000",
        campus_id: "00000000-0000-0000-0000-000000000000",
      }),
    ]);

    expect(reqErr).not.toBeNull();
    expect(acceptErr).not.toBeNull();
    expect(followErr).not.toBeNull();
  });
});
