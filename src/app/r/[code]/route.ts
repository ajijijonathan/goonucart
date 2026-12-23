import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("requests")
    .select("id")
    .eq("short_code", code)
    .maybeSingle();

  const origin = new URL(request.url).origin;
  if (!data) {
    return NextResponse.redirect(`${origin}/requests`);
  }

  return NextResponse.redirect(`${origin}/requests/${data.id}`);
}
