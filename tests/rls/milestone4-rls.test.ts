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

describe.skipIf(!supabaseUrl || !supabaseKey)("Milestone 4 Deals, Secrets & Ratings RLS", () => {
  const anon = createClient<Database>(supabaseUrl!, supabaseKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  it("blocks anon from reading deals, deal_secrets, and notifications", async () => {
    const [deals, secrets, notifs] = await Promise.all([
      anon.from("deals").select("*"),
      anon.from("deal_secrets").select("*"),
      anon.from("notifications").select("*"),
    ]);

    for (const res of [deals, secrets, notifs]) {
      if (!res.error) {
        expect(res.data).toEqual([]);
      }
    }
  });

  it("blocks anon from calling deal-code RPCs or inserting unverified ratings", async () => {
    const [{ error: createErr }, { error: verifyErr }, { error: rateErr }] = await Promise.all([
      anon.rpc("create_deal_with_code", {
        p_buyer_id: "00000000-0000-0000-0000-000000000000",
        p_listing_id: "00000000-0000-0000-0000-000000000000",
      }),
      anon.rpc("verify_deal_code", {
        p_deal_id: "00000000-0000-0000-0000-000000000000",
        p_code: "1234",
      }),
      anon.from("ratings").insert({
        deal_id: "00000000-0000-0000-0000-000000000000",
        rater_id: "00000000-0000-0000-0000-000000000000",
        ratee_id: "11111111-1111-1111-1111-111111111111",
        score: 5,
        comment: "Fake rating",
      }),
    ]);

    expect(createErr).not.toBeNull();
    expect(verifyErr).not.toBeNull();
    expect(rateErr).not.toBeNull();
  });
});
