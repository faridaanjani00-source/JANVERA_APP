import { cookies } from "next/headers";
import { DEMO_COOKIE, DEMO_EMAIL, DEMO_USER_ID } from "@/lib/demo";
import { isLocalMode } from "@/lib/runtime-mode";
import { createClient } from "@/lib/supabase/server";

export interface AppUser {
  id: string;
  email: string | null | undefined;
  createdAt: string | null;
  lastSignInAt: string | null;
  emailConfirmedAt: string | null;
  isDemo: boolean;
  status: "active" | "inactive";
}

export async function getCurrentUser(): Promise<AppUser | null> {
  if (await isLocalMode()) {
    const store = await cookies();
    const isDemoCookie = store.get(DEMO_COOKIE)?.value === "1";
    return {
      id: DEMO_USER_ID,
      email: DEMO_EMAIL,
      createdAt: "2026-01-01T00:00:00.000Z",
      lastSignInAt: new Date().toISOString(),
      emailConfirmedAt: "2026-01-01T00:00:00.000Z",
      isDemo: true || isDemoCookie,
      status: "active",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const isDemoUser = (user.email ?? "").toLowerCase() === DEMO_EMAIL.toLowerCase();
  if (!isDemoUser && !user.email_confirmed_at) {
    return null;
  }

  const isBanned = Boolean(
    (user as { banned_until?: string | null }).banned_until &&
      new Date((user as { banned_until?: string }).banned_until as string) > new Date(),
  );

  return {
    id: user.id,
    email: user.email,
    createdAt: user.created_at ?? null,
    lastSignInAt: user.last_sign_in_at ?? null,
    emailConfirmedAt: user.email_confirmed_at ?? null,
    isDemo: isDemoUser,
    status: isBanned ? "inactive" : "active",
  };
}
