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

describe.skipIf(!supabaseUrl || !supabaseKey)(
  "Milestone 5 Verification, Reports & Admin RLS",
  () => {
    const anon = createClient<Database>(supabaseUrl!, supabaseKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    it("blocks anon from reading or writing verification_requests and reports", async () => {
      const [verifRead, repRead, verifInsert, repInsert] = await Promise.all([
        anon.from("verification_requests").select("*"),
        anon.from("reports").select("*"),
        anon.from("verification_requests").insert({
          user_id: "00000000-0000-0000-0000-000000000000",
          campus_id: "00000000-0000-0000-0000-000000000000",
          id_storage_path: "fake/id.jpg",
        }),
        anon.from("reports").insert({
          reporter_id: "00000000-0000-0000-0000-000000000000",
          target_type: "listing",
          target_id: "00000000-0000-0000-0000-000000000000",
          reason: "spam",
        }),
      ]);

      if (!verifRead.error) expect(verifRead.data).toEqual([]);
      if (!repRead.error) expect(repRead.data).toEqual([]);
      expect(verifInsert.error).not.toBeNull();
      expect(repInsert.error).not.toBeNull();
    });

    it("blocks anon from uploading to private student-ids bucket", async () => {
      const { error } = await anon.storage
        .from("student-ids")
        .upload("anon/fake-id.jpg", new Blob(["fake"]), {
          contentType: "image/jpeg",
        });
      expect(error).not.toBeNull();
    });
  }
);
