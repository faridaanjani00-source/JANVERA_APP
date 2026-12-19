import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null, fallback: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next");
  const oauthError = searchParams.get("error");
  const oauthErrorDescription = searchParams.get("error_description")?.toLowerCase() ?? "";

  if (oauthError || oauthErrorDescription) {
    return NextResponse.redirect(
      `${origin}/login?oauth_error=${oauthError === "access_denied" ? "cancelled" : "failed"}`,
    );
  }

  const supabase = await createClient();

  let verified = false;
  let errorCode = "";

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      verified = true;
    } else {
      errorCode = error.message;
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      verified = true;
    } else {
      errorCode = error.message;
    }
  } else {
    return NextResponse.redirect(`${origin}/login?verify_error=invalid`);
  }

  if (!verified) {
    const isExpired = errorCode.toLowerCase().includes("expired");
    return NextResponse.redirect(
      `${origin}/login?verify_error=${isExpired ? "expired" : "invalid"}`,
    );
  }

  if (type === "recovery") {
    return NextResponse.redirect(`${origin}${safeNextPath(nextParam, "/reset-password")}`);
  }

  if (type === "email_change") {
    return NextResponse.redirect(`${origin}${safeNextPath(nextParam, "/pengaturan?email_verified=1")}`);
  }

  if (type === "signup" || type === "email") {
    // Akhiri sesi sementara agar pengguna masuk secara sadar melalui halaman login
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(`${origin}/login?verified=1`);
  }

  // Fallback jika parameter type tidak disertakan oleh template default Supabase
  const destination = safeNextPath(nextParam, "/login?verified=1");
  if (destination.startsWith("/login")) {
    await supabase.auth.signOut({ scope: "local" });
  }
  return NextResponse.redirect(`${origin}${destination}`);
}
