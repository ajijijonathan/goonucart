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

describe.skipIf(!supabaseUrl || !supabaseKey)("Milestone 2 Listings RLS Security Checks", () => {
  const anon = createClient<Database>(supabaseUrl!, supabaseKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  it("allows anon to query public active listings and listing_images cleanly", async () => {
    const { data, error } = await anon
      .from("listings")
      .select("id, title, price_ngn, images:listing_images(id, public_url, position)")
      .eq("status", "active")
      .limit(5);

    expect(error).toBeNull();
    expect(Array.isArray(data)).toBe(true);
  });

  it("blocks anon from inserting listings or listing_images", async () => {
    const { error: listErr } = await anon.from("listings").insert({
      short_code: "unauth1",
      seller_id: "00000000-0000-0000-0000-000000000000",
      campus_id: "00000000-0000-0000-0000-000000000000",
      category_id: "00000000-0000-0000-0000-000000000000",
      title: "Unauthorized listing",
      description: "Should be blocked by RLS",
      price_ngn: 5000,
      condition: "good",
    });
    expect(listErr).not.toBeNull();

    const { error: imgErr } = await anon.from("listing_images").insert({
      listing_id: "00000000-0000-0000-0000-000000000000",
      storage_path: "fake/path.webp",
      public_url: "https://example.com/fake.webp",
      position: 0,
    });
    expect(imgErr).not.toBeNull();
  });

  it("blocks anon from uploading to listing-images storage bucket", async () => {
    const { error } = await anon.storage
      .from("listing-images")
      .upload("anon-test/blocked.jpg", new Blob(["test"]), {
        contentType: "image/jpeg",
      });
    expect(error).not.toBeNull();
  });
});
