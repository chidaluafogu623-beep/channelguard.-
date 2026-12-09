import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next");
  const safeNext = requestedNext === "/reset-password" ? requestedNext : null;
  if (!code) return NextResponse.redirect(new URL("/login?message=confirmation_failed", origin));

  const supabase = await createClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    console.error("[CHANNELGUARD AUTH] callback exchange failed", exchangeError);
    return NextResponse.redirect(new URL("/login?message=confirmation_failed", origin));
  }

  if (safeNext) return NextResponse.redirect(new URL(safeNext, origin));

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    console.error("[CHANNELGUARD AUTH] callback session missing", userError);
    return NextResponse.redirect(new URL("/login?message=confirmation_failed", origin));
  }

  const { data: workspace, error } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[CHANNELGUARD AUTH] callback workspace lookup failed", error);
    return NextResponse.redirect(new URL("/login?message=workspace_check_failed", origin));
  }
  const destination = safeNext || (workspace ? "/dashboard" : "/onboarding");
  return NextResponse.redirect(new URL(destination, origin));
}
