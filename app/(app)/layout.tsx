import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "@/lib/actions/auth";
import { getAccountsWithBalance } from "@/lib/queries";
import { isLocalMode } from "@/lib/runtime-mode";
import { resetDemoData } from "@/lib/actions/demo";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";
import { AvatarView } from "@/components/brand/AvatarView";
import { getProfile } from "@/lib/queries-janvera";

const navItems = [
  { href: "/ringkasan", label: "Ringkasan", icon: "◈" },
  { href: "/transaksi", label: "Transaksi", icon: "⇄" },
  { href: "/pengeluaran", label: "Pengeluaran", icon: "↘" },
  { href: "/pemasukan", label: "Pemasukan", icon: "↗" },
  { href: "/sumber-dana", label: "Sumber Dana", icon: "▣" },
  { href: "/anggaran", label: "Anggaran Bulanan", icon: "◎" },
  { href: "/tabungan", label: "Target Tabungan", icon: "◇" },
  { href: "/tagihan", label: "Tagihan & Pengingat", icon: "◷" },
  { href: "/kalender", label: "Kalender Keuangan", icon: "▦" },
  { href: "/transaksi#transaksi-berulang", label: "Transaksi Berulang", icon: "⟳" },
  { href: "/analisis", label: "Analisis", icon: "◔" },
  { href: "/laporan", label: "Laporan Keuangan", icon: "▤" },
];

const mobileItems = ["/ringkasan", "/pengeluaran", "/pemasukan", "/tabungan", "/profil"];

export default async function AppLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [accounts, profile] = await Promise.all([
    getAccountsWithBalance(user.id),
    getProfile(user.id, user.email),
  ]);
  const needsOnboarding = accounts.length === 0;
  const demoMode = await isLocalMode();

  return (
    <div className="min-h-screen bg-[#fbf7f6]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[288px] flex-col border-r border-[#7a2231] bg-[linear-gradient(180deg,#6f1d2a_0%,#54131e_100%)] text-white md:flex">
        <div className="shrink-0 border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white p-1 ring-1 ring-white/20">
              <JanveraLogoMark className="h-11 w-11" priority />
            </div>
            <div>
              <p className="text-[1.4rem] font-semibold tracking-[0.18em] text-white">JANVÉRA</p>
              <p className="text-[9px] font-medium tracking-[0.18em] text-[#f0d9d5]/90">
                PERSONAL FINANCE MANAGER
              </p>
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[#f0d9d5]/85">
            Kelola uang hari ini, wujudkan impian esok hari.
          </p>
        </div>

        <nav className="janvera-sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-4">
          <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.2em] text-[#e7c9c4]/70">
            MENU UTAMA
          </p>
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-[#f7ecea]/90 transition hover:bg-white/10 hover:text-white"
            >
              <span className="w-5 text-center text-base text-[#e7c9c4] transition group-hover:text-white">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 bg-[#4d111b]/60 p-4">
          <Link href="/profil" className="flex items-center gap-3 rounded-2xl bg-white/8 p-2.5 ring-1 ring-white/10 transition hover:bg-white/14">
            <AvatarView
              avatarId={profile.avatar_id}
              avatarUrl={profile.avatar_url}
              userId={user.id}
              className="h-10 w-10 shrink-0 rounded-full bg-white ring-2 ring-[#c8a96a]/70"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-white">
                {profile.full_name || "Pengguna JANVÉRA"}
              </p>
              <p className="truncate text-[11px] text-[#f0d9d5]/75">{user.email}</p>
            </div>
            <span className="text-lg text-[#e7c9c4]" aria-hidden="true">›</span>
          </Link>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href="/profil" className="rounded-xl bg-white/10 px-3 py-2 text-center text-xs font-medium text-white transition hover:bg-white/18">
              Pengaturan
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="h-full w-full rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/18"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="md:pl-[288px]">
        <div className="sticky top-0 z-20 border-b border-[#eadfdd] bg-[#fbf7f6]/92 backdrop-blur md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/ringkasan" className="flex items-center gap-2">
              <div className="rounded-xl bg-white p-1 ring-1 ring-[#eadfdd]">
                <Image src="/janvera/icon-32.png" alt="Logo JANVÉRA" width={28} height={28} />
              </div>
              <div>
                <p className="text-sm font-bold tracking-[0.14em] text-[#6f1d2a]">JANVÉRA</p>
                <p className="text-[9px] tracking-[0.12em] text-[#7a6a6a]">PERSONAL FINANCE MANAGER</p>
              </div>
            </Link>
            <Link href="/profil" className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-[#e6cfc9]">
              <AvatarView
              avatarId={profile.avatar_id}
              avatarUrl={profile.avatar_url}
              userId={user.id}
              className="h-10 w-10 shrink-0 rounded-full bg-white ring-2 ring-[#c8a96a]/70"
            />
            </Link>
          </div>
        </div>

        {demoMode && (
          <div className="m-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e8d2c8] bg-[#fff8f6] p-3 text-sm text-[#7a3a35] md:m-8">
            <span>
              <strong>Mode demo lokal</strong> aktif — data disimpan di browser ini, tidak ke server.
            </span>
            <form action={resetDemoData}>
              <button type="submit" className="janvera-btn-secondary !px-3 !py-1.5 !text-xs">Reset data demo</button>
            </form>
          </div>
        )}

        {needsOnboarding && (
          <div className="m-4 rounded-2xl border border-[#ecd9b8] bg-[#fffaf0] p-4 text-sm text-[#7a5a2a] md:m-8">
            Belum ada sumber dana.{" "}
            <Link href="/sumber-dana?onboarding=1" className="font-semibold text-[#6f1d2a] underline">
              Tambahkan dompet atau rekening dulu
            </Link>
            .
          </div>
        )}

        <main className="pb-28 md:pb-8">{children}</main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#eadfdd] bg-white/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-5 gap-0">
          {navItems.filter((i) => mobileItems.includes(i.href)).map((item) => (
            <Link key={item.label} href={item.href} className="flex flex-col items-center px-1 py-2.5 text-[10px] font-medium text-[#7a6a6a]">
              <span className="text-base text-[#8f2436]">{item.icon}</span>
              <span className="mt-0.5 truncate">{item.label.split(" ")[0]}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
