import { redirect } from "next/navigation";
import packageJson from "@/package.json";
import { getCurrentUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries-janvera";
import { SettingsManager } from "@/components/SettingsManager";

export default async function PengaturanPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [profile, params] = await Promise.all([
    getProfile(user.id, user.email),
    searchParams,
  ]);
  const initialModal =
    params.tab === "email"
      ? "email"
      : params.tab === "password"
        ? "password"
        : params.tab === "security"
          ? "security"
          : null;

  return (
    <SettingsManager
      profile={profile}
      email={user.email ?? ""}
      lastSignInAt={user.lastSignInAt}
      emailVerified={Boolean(user.emailConfirmedAt)}
      appVersion={packageJson.version}
      initialModal={initialModal}
    />
  );
}
