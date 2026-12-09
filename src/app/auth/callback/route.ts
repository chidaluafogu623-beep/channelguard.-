import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: business } = await supabase.from("businesses").select("id,onboarding_completed").eq("owner_id", user.id).order("created_at", { ascending: true }).limit(1).maybeSingle();
        return NextResponse.redirect(new URL(business?.onboarding_completed ? "/dashboard" : "/onboarding", origin));
      }
    }
  }
  return NextResponse.redirect(new URL("/login?message=confirmation_failed", origin));
}
