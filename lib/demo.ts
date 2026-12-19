import { cookies } from "next/headers";

import {
  DEMO_COOKIE,
  DEMO_EMAIL,
  DEMO_FULL_NAME,
  DEMO_PASSWORD,
  DEMO_STATE_COOKIE,
  DEMO_USER_ID,
} from "@/lib/demo-constants";

export { DEMO_COOKIE, DEMO_STATE_COOKIE, DEMO_USER_ID, DEMO_EMAIL, DEMO_FULL_NAME, DEMO_PASSWORD };

export async function isDemoMode(): Promise<boolean> {
  const store = await cookies();
  return store.get(DEMO_COOKIE)?.value === "1";
}
