import { DEMO_EMAIL, DEMO_USER_ID } from "@/lib/demo";
import { isLocalMode } from "@/lib/runtime-mode";
import { createClient } from "@/lib/supabase/server";

export interface AppUser {
  id: string;
  email: string | null | undefined;
}

export async function getCurrentUser(): Promise<AppUser | null> {
  if (await isLocalMode()) {
    return { id: DEMO_USER_ID, email: DEMO_EMAIL };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;
  return { id: user.id, email: user.email };
}
