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
    <div className="mx-auto w-full max-w-4xl p-4 md:p-8">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
        <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Profil & Pengaturan</h1>
        <p className="mt-1 text-sm text-[#7a6a6a]">
          Kelola identitas, avatar karakter, dan preferensi akun Anda.
        </p>
      </header>
      <ProfileManager
        profile={profile}
        email={user.email ?? ""}
        userId={user.id}
        localMode={localMode}
      />
    </div>
  );
}
