"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/actions/auth";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";
import { AvatarView } from "@/components/brand/AvatarView";
import { PreferencesProvider, usePreferences } from "@/components/PreferencesProvider";
import {
  ChevronRightIcon,
  LogOutIcon,
  SettingsIcon,
} from "@/components/ui/JanveraIcons";
import type { Profile } from "@/lib/janvera";

type AppShellProps = {
  children: ReactNode;
  userId: string;
  email: string;
  profile: Profile;
  needsOnboarding: boolean;
  localMode: boolean;
};

function AppShellInner({
  children,
  userId,
  email,
  profile,
  needsOnboarding,
  localMode,
}: AppShellProps) {
  const pathname = usePathname();
  const { dict } = usePreferences();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: "/ringkasan", label: dict.nav.ringkasan, icon: "◈" },
    { href: "/transaksi", label: dict.nav.transaksi, icon: "⇄" },
    { href: "/pengeluaran", label: dict.nav.pengeluaran, icon: "↘" },
    { href: "/pemasukan", label: dict.nav.pemasukan, icon: "↗" },
    { href: "/sumber-dana", label: dict.nav.sumberDana, icon: "▣" },
    { href: "/anggaran", label: dict.nav.anggaran, icon: "◎" },
    { href: "/tabungan", label: dict.nav.tabungan, icon: "◇" },
    { href: "/tagihan", label: dict.nav.tagihan, icon: "◷" },
    { href: "/kalender", label: dict.nav.kalender, icon: "▦" },
    { href: "/transaksi#transaksi-berulang", label: dict.nav.berulang, icon: "⟳" },
    { href: "/analisis", label: dict.nav.analisis, icon: "◔" },
    { href: "/laporan", label: dict.nav.laporan, icon: "▤" },
  ];

  const mobileItems = [
    { href: "/ringkasan", label: dict.nav.ringkasan.split(" ")[0], icon: "◈" },
    { href: "/pengeluaran", label: dict.nav.pengeluaran.split(" ")[0], icon: "↘" },
    { href: "/pemasukan", label: dict.nav.pemasukan.split(" ")[0], icon: "↗" },
    { href: "/tabungan", label: dict.nav.tabungan.split(" ")[0], icon: "◇" },
    { href: "/profil", label: dict.profile.title.split(" ")[0], icon: "◉" },
  ];

  const displayName = profile.full_name || "Pengguna JANVÉRA";
  const isProfileActive = pathname === "/profil";
  const isSettingsActive = pathname === "/pengaturan";

  return (
    <div className="janvera-app-shell min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="janvera-sidebar-surface fixed inset-y-0 left-0 z-30 hidden w-[288px] flex-col border-r text-white lg:flex">
        <div className="shrink-0 border-b border-white/10 px-5 py-5">
          <Link href="/ringkasan" className="flex items-center gap-3">
            <div className="rounded-2xl bg-white p-1 ring-1 ring-white/20">
              <JanveraLogoMark className="h-11 w-11" priority />
            </div>
            <div className="min-w-0">
              <p className="text-[1.4rem] font-semibold tracking-[0.18em] text-white">JANVÉRA</p>
              <p className="text-[9px] font-medium tracking-[0.18em] text-[#f0d9d5]/90">
                {dict.brandSubtitle}
              </p>
            </div>
          </Link>
          <p className="mt-3 text-[11px] leading-relaxed text-[#f0d9d5]/85">
            {dict.brandTagline}
          </p>
        </div>

        <nav className="janvera-sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-4">
          <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.2em] text-[#e7c9c4]/70">
            {dict.menuMain}
          </p>
          {navItems.map((item) => {
            const baseHref = item.href.split("#")[0];
            const active =
              !item.href.includes("#") &&
              (pathname === baseHref || pathname.startsWith(`${baseHref}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
                  active
                    ? "bg-white/18 text-white shadow-sm ring-1 ring-white/15"
                    : "text-[#f7ecea]/90 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="w-5 text-center text-base text-[#e7c9c4] transition group-hover:text-white">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Profile Card & Actions */}
        <div className="shrink-0 border-t border-white/10 bg-black/20 p-4">
          <Link
            href="/profil"
            className={`group flex items-center gap-3 rounded-2xl p-2.5 ring-1 transition ${
              isProfileActive
                ? "bg-white/18 ring-white/30"
                : "bg-white/10 ring-white/12 hover:bg-white/16"
            }`}
          >
            <AvatarView
              avatarId={profile.avatar_id}
              avatarUrl={profile.avatar_url}
              userId={localMode ? userId : undefined}
              className="h-11 w-11 shrink-0 rounded-full bg-white ring-2 ring-[#c8a96a]/75"
            />
            <div className="min-w-0 flex-1">
              <p className="break-words text-[13px] font-semibold leading-snug text-white line-clamp-2">
                {displayName}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#f0d9d5]/78">{email}</p>
            </div>
            <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#e7c9c4] transition group-hover:translate-x-0.5 group-hover:text-white" />
          </Link>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <Link
              href="/pengaturan"
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white transition ${
                isSettingsActive
                  ? "bg-white/24 ring-1 ring-white/25"
                  : "bg-white/10 hover:bg-white/18"
              }`}
            >
              <SettingsIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{dict.settings}</span>
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="flex h-full w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/18"
              >
                <LogOutIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{dict.logout}</span>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-[288px]">
        {/* Mobile Header */}
        <div className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--background)]/92 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3">
            <Link href="/ringkasan" className="flex min-w-0 items-center gap-2">
              <div className="shrink-0 rounded-xl bg-white p-1 ring-1 ring-[#eadfdd]">
                <Image src="/janvera/icon-32.png" alt="Logo JANVÉRA" width={28} height={28} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-[0.14em] text-[#6f1d2a]">JANVÉRA</p>
                <p className="truncate text-[9px] tracking-[0.12em] text-[#7a6a6a]">
                  {dict.brandSubtitle}
                </p>
              </div>
            </Link>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface)] text-lg font-semibold text-[#6f1d2a] transition hover:bg-[#f8ecea]"
              >
                {mobileMenuOpen ? "×" : "☰"}
              </button>
              <Link
                href="/pengaturan"
                aria-label={dict.settings}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface)] text-[#6f1d2a] transition hover:bg-[#f8ecea]"
              >
                <SettingsIcon className="h-4.5 w-4.5" />
              </Link>
              <Link
                href="/profil"
                aria-label={dict.profile.title}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-2 ring-[#c8a96a]/65"
              >
                <AvatarView
                  avatarId={profile.avatar_id}
                  avatarUrl={profile.avatar_url}
                  userId={localMode ? userId : undefined}
                  className="h-9 w-9 shrink-0 rounded-full bg-white"
                />
              </Link>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
            <button
              type="button"
              aria-label="Tutup menu"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-[#2a1f1f]/40 backdrop-blur-[2px]"
            />
            <aside className="janvera-sidebar-surface relative flex h-full w-[min(86vw,320px)] flex-col text-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
                <Link href="/ringkasan" onClick={() => setMobileMenuOpen(false)} className="flex min-w-0 items-center gap-3">
                  <div className="rounded-2xl bg-white p-1 ring-1 ring-white/20">
                    <JanveraLogoMark className="h-10 w-10" priority />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold tracking-[0.16em] text-white">JANVÉRA</p>
                    <p className="truncate text-[8px] tracking-[0.14em] text-[#f0d9d5]/90">{dict.brandSubtitle}</p>
                  </div>
                </Link>
                <button type="button" onClick={() => setMobileMenuOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl text-white" aria-label="Tutup menu">×</button>
              </div>
              <nav className="janvera-sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-4">
                <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.2em] text-[#e7c9c4]/70">{dict.menuMain}</p>
                {navItems.map((item) => {
                  const baseHref = item.href.split("#")[0];
                  const active = pathname === baseHref || pathname.startsWith(`${baseHref}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active ? "bg-white/18 text-white shadow-sm ring-1 ring-white/15" : "text-[#f7ecea]/90 hover:bg-white/10 hover:text-white"}`}
                    >
                      <span className="w-5 text-center text-base text-[#e7c9c4]">{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="shrink-0 border-t border-white/10 bg-black/20 p-4">
                <Link href="/profil" onClick={() => setMobileMenuOpen(false)} className="flex min-h-12 items-center gap-3 rounded-2xl bg-white/10 p-2.5 ring-1 ring-white/12">
                  <AvatarView avatarId={profile.avatar_id} avatarUrl={profile.avatar_url} userId={localMode ? userId : undefined} className="h-10 w-10 shrink-0 rounded-full bg-white ring-2 ring-[#c8a96a]/75" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{displayName}</p>
                    <p className="truncate text-[11px] text-[#f0d9d5]/78">{email}</p>
                  </div>
                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#e7c9c4]" />
                </Link>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link href="/pengaturan" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2 text-xs font-medium text-white">
                    <SettingsIcon className="h-4 w-4" /> {dict.settings}
                  </Link>
                  <form action={signOut}>
                    <button type="submit" className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2 text-xs font-medium text-white">
                      <LogOutIcon className="h-4 w-4" /> {dict.logout}
                    </button>
                  </form>
                </div>
              </div>
            </aside>
          </div>
        )}

        {needsOnboarding && (
          <div className="m-4 rounded-2xl border border-[#ecd9b8] bg-[#fffaf0] p-4 text-sm text-[#7a5a2a] md:mx-8 md:mt-8 md:mb-0">
            {dict.dashboard.onboardingMissing}{" "}
            <Link href="/sumber-dana?onboarding=1" className="font-semibold text-[#6f1d2a] underline">
              {dict.dashboard.onboardingLink}
            </Link>
            .
          </div>
        )}

        <main className="pb-28 lg:pb-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="janvera-mobile-bottom-nav fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-soft)] bg-white/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5 gap-0">
          {mobileItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center px-1 py-2.5 text-[10px] font-medium transition ${
                  active ? "text-[var(--janvera-accent-text)] font-semibold" : "text-[#7a6a6a]"
                }`}
              >
                <span className="text-base text-[#8f2436]">{item.icon}</span>
                <span className="mt-0.5 truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function AppShell(props: AppShellProps) {
  return (
    <PreferencesProvider
      initialTheme={props.profile.theme}
      initialAccent={props.profile.accent}
      initialLanguage={props.profile.language}
      userId={props.userId}
    >
      <AppShellInner {...props} />
    </PreferencesProvider>
  );
}
