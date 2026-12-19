import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_COOKIE, DEMO_EMAIL } from "@/lib/demo-constants";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { flowType: "pkce" },
      cookieOptions: {
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: {
          name: string;
          value: string;
          options: CookieOptions;
        }[]) {
          try {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value),
            );
            supabaseResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options),
            );
          } catch {
            // Called from a Server Component — ignore cookie mutation
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const publicPaths = ["/login", "/daftar", "/reset-password"];
  const isPublicPath =
    publicPaths.includes(pathname) || pathname.startsWith("/auth/");
  const isDemo = request.cookies.get(DEMO_COOKIE)?.value === "1";

  const isDemoUser =
    isDemo ||
    (user?.email ?? "").toLowerCase() === DEMO_EMAIL.toLowerCase();
  const isVerifiedUser = Boolean(user && (user.email_confirmed_at || isDemoUser));

  if (!isVerifiedUser && !isDemo && !isPublicPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    if (user && !user.email_confirmed_at) {
      url.searchParams.set("unverified", "1");
    }
    return NextResponse.redirect(url);
  }

  if ((isVerifiedUser || isDemo) && (pathname === "/login" || pathname === "/daftar")) {
    const url = request.nextUrl.clone();
    url.pathname = "/ringkasan";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
