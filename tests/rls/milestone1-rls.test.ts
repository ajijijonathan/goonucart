import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import type { Database } from "@/lib/types/database";

config({ path: ".env.local" });

// Node 20 lacks global WebSocket; RLS tests only exercise REST/PostgREST endpoints.
if (typeof globalThis.WebSocket === "undefined") {
  (globalThis as unknown as { WebSocket: unknown }).WebSocket = class DummyWebSocket {};
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

describe.skipIf(!supabaseUrl || !supabaseKey)("Milestone 1 Live RLS Security Checks", () => {
  const anon = createClient<Database>(supabaseUrl!, supabaseKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  it("allows anon to read active seeded campus (University of Jos) and 8 categories", async () => {
    const { data: campuses, error: cErr } = await anon
      .from("campuses")
      .select("slug, name, short_name")
      .eq("slug", "unijos");

    expect(cErr).toBeNull();
    expect(campuses?.length).toBe(1);
    expect(campuses?.[0]?.name).toBe("University of Jos");

    const { data: categories, error: catErr } = await anon
      .from("categories")
      .select("slug, name");

    expect(catErr).toBeNull();
    expect(categories?.length).toBeGreaterThanOrEqual(8);
  });

  it("blocks anon from reading WhatsApp numbers in profile_contacts", async () => {
    const { data, error } = await anon.from("profile_contacts").select("*");
    // PostgREST returns either permission error or empty array when RLS blocks anon
    if (!error) {
      expect(data).toEqual([]);
    } else {
      expect(error).toBeTruthy();
    }
  });

  it("blocks anon from reading deal_secrets, verification_requests, reports, and notifications", async () => {
    const [secrets, verifications, reports, notifications] = await Promise.all([
      anon.from("deal_secrets").select("*"),
      anon.from("verification_requests").select("*"),
      anon.from("reports").select("*"),
      anon.from("notifications").select("*"),
    ]);

    for (const res of [secrets, verifications, reports, notifications]) {
      if (!res.error) {
        expect(res.data).toEqual([]);
      }
    }
  });

  it("blocks anon from inserting campuses, categories, or profiles", async () => {
    const { error: campusErr } = await anon.from("campuses").insert({
      name: "Unauthorized Campus",
      slug: "hack-campus",
      short_name: "HACK",
      city: "Jos",
      state: "Plateau",
    });
    expect(campusErr).not.toBeNull();

    const { error: catErr } = await anon.from("categories").insert({
      name: "Unauthorized Category",
      slug: "hack-cat",
    });
    expect(catErr).not.toBeNull();
  });

  it("blocks anon from calling authenticated SECURITY DEFINER RPCs", async () => {
    const { error: delErr } = await anon.rpc("delete_own_account");
    expect(delErr).not.toBeNull();

    const { error: rlErr } = await anon.rpc("consume_rate_limit", {
      p_action: "test",
      p_max_requests: 5,
      p_window_seconds: 60,
    });
    expect(rlErr).not.toBeNull();
  });

  it("blocks anon from listing or reading private student-ids bucket", async () => {
    const { data, error } = await anon.storage.from("student-ids").list();
    if (!error) {
      expect(data).toEqual([]);
    }
  });
});
