import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries-janvera";
import { isLocalMode } from "@/lib/runtime-mode";
import { ProfileManager } from "@/components/ProfileManager";

export default async function ProfilPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [profile, localMode] = await Promise.all([
    getProfile(user.id, user.email),
    isLocalMode(),
  ]);

  return (
    <ProfileManager
      profile={profile}
      email={user.email ?? ""}
      userId={user.id}
      joinedAt={user.createdAt}
      isDemo={user.isDemo}
      accountStatus={user.status}
      emailVerified={Boolean(user.emailConfirmedAt)}
      localMode={localMode}
    />
  );
}
