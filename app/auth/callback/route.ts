import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getAppOrigin } from "@/lib/auth-redirect";

function safeNextPath(value: string | null, fallback: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin: requestOrigin } = new URL(request.url);
  const origin = getAppOrigin(requestOrigin);
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, origin));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next");
  const oauthError = searchParams.get("error");
  const oauthErrorDescription = searchParams.get("error_description")?.toLowerCase() ?? "";

  if (oauthError || oauthErrorDescription) {
    return redirectTo(`/login?oauth_error=${oauthError === "access_denied" ? "cancelled" : "failed"}`);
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
    return redirectTo("/login?verify_error=invalid");
  }

  if (!verified) {
    const isExpired = errorCode.toLowerCase().includes("expired");
    return redirectTo(`/login?verify_error=${isExpired ? "expired" : "invalid"}`);
  }

  if (type === "recovery") {
    return redirectTo(safeNextPath(nextParam, "/reset-password"));
  }

  if (type === "email_change") {
    return redirectTo(safeNextPath(nextParam, "/pengaturan?email_verified=1"));
  }

  if (type === "signup" || type === "email") {
    // Akhiri sesi sementara agar pengguna masuk secara sadar melalui halaman login
    await supabase.auth.signOut({ scope: "local" });
    return redirectTo("/login?verified=1");
  }

  // Fallback jika parameter type tidak disertakan oleh template default Supabase
  const destination = safeNextPath(nextParam, "/login?verified=1");
  if (destination.startsWith("/login")) {
    await supabase.auth.signOut({ scope: "local" });
  }
  return redirectTo(destination);
}
