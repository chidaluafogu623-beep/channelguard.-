import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookieOptions: {
      name: "channelguard-auth",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet: { name: string; value: string; options: any }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getUser() validates/refreshes the server session before any protected page renders.
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const isSetupPage = pathname === "/onboarding" || pathname === "/setup";
  const isProtectedPage =
    pathname === "/dashboard" ||
    pathname === "/nexa" ||
    pathname.startsWith("/growthpilot") ||
    pathname.startsWith("/discover") ||
    pathname.startsWith("/partnerlink") ||
    pathname.startsWith("/guardian") ||
    pathname.startsWith("/pulse") ||
    pathname.startsWith("/automation") ||
    pathname.startsWith("/settings");

  console.info("[CHANNELGUARD GUARD] session found", Boolean(user), "path", pathname);
  if (authError) console.error("[CHANNELGUARD GUARD] session resolution error", authError);

  if (!user) {
    if (isProtectedPage || isSetupPage) {
      console.info("[CHANNELGUARD GUARD] redirect target", "/login");
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return response;
  }

  console.info("[CHANNELGUARD GUARD] user id", user.id);
  if (!isAuthPage && !isSetupPage && !isProtectedPage) return response;

  const { data: workspace, error: workspaceError } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (workspaceError) {
    console.error("[CHANNELGUARD GUARD] workspace lookup failed", workspaceError);
    // Fail closed: never send an existing user to setup when the lookup failed.
    return new NextResponse("We couldn't verify your workspace. Refresh and try again.", { status: 503 });
  }

  console.info("[CHANNELGUARD GUARD] workspace found", Boolean(workspace));
  const destination = workspace ? "/dashboard" : "/onboarding";
  console.info("[CHANNELGUARD GUARD] redirect target", destination);

  if (isAuthPage || isSetupPage) {
    if ((workspace && (isAuthPage || isSetupPage)) || (!workspace && isAuthPage)) {
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }
  if (isProtectedPage && !workspace) {
    return NextResponse.redirect(new URL("/onboarding", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
