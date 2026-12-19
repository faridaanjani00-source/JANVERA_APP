import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseReady } from "@/lib/supabase/availability";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  // Saat tabel database belum tersedia, biarkan rute autentikasi tetap dapat diakses.
  if (!(await isSupabaseReady())) {
    return NextResponse.next({ request });
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (next image optimization)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     * - files with a dot in the name
     * - /login, /daftar, /reset-password, /auth/* (public)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*|login|daftar|reset-password|auth/).*)",
  ],
};
