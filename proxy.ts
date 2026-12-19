import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseReady } from "@/lib/supabase/availability";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  // Saat Supabase belum siap, seluruh halaman diakses dalam mode lokal.
  // Jangan memblokirnya dengan redirect login maupun memanggil auth Supabase.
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
     * - /login, /daftar, /reset-password (public)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*|login|daftar|reset-password).*)",
  ],
};
