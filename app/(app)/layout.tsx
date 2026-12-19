import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAccountsWithBalance } from "@/lib/queries";
import { isLocalMode } from "@/lib/runtime-mode";
import { getProfile } from "@/lib/queries-janvera";
import { AppShell } from "@/components/AppShell";

export default async function AppLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [accounts, profile, localMode] = await Promise.all([
    getAccountsWithBalance(user.id),
    getProfile(user.id, user.email),
    isLocalMode(),
  ]);

  return (
    <AppShell
      userId={user.id}
      email={user.email ?? ""}
      profile={profile}
      needsOnboarding={accounts.length === 0}
      localMode={localMode}
    >
      {children}
    </AppShell>
  );
}
