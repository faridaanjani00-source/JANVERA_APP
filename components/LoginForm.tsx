"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/auth-error";
import { demoSignIn } from "@/lib/actions/demo";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";

type LoginFormProps = { localMode: boolean };

export function LoginForm({ localMode }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) {
      setError(friendlyAuthError(signInError.message));
      return;
    }
    try {
      if (remember) window.localStorage.setItem("janvera_remember_email", email);
      else window.localStorage.removeItem("janvera_remember_email");
    } catch {
      // Preferensi opsional.
    }
    router.push("/ringkasan");
    router.refresh();
  }

  async function handleForgotPassword() {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Masukkan email Anda terlebih dahulu, lalu klik Lupa password.");
      return;
    }
    setSendingReset(true);
    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSendingReset(false);
    if (resetError) setError(friendlyAuthError(resetError.message));
    else setNotice("Tautan penggantian password telah dikirim ke email Anda.");
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      {/* Panel identitas JANVÉRA */}
      <section className="relative hidden overflow-hidden bg-[linear-gradient(150deg,#6f1d2a_0%,#5a1622_48%,#3f0e17_100%)] px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full bg-[#d9887a]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-[#c8a96a]/10 blur-3xl" />

        <div className="relative flex items-center gap-4">
          <div className="rounded-3xl bg-white p-2 shadow-xl shadow-black/10">
            <JanveraLogoMark className="h-16 w-16" priority />
          </div>
          <div>
            <p className="text-2xl font-semibold tracking-[0.2em]">JANVÉRA</p>
            <p className="text-[10px] font-medium tracking-[0.24em] text-[#f0d9d5]/85">
              PERSONAL FINANCE MANAGER
            </p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="text-xs font-semibold tracking-[0.28em] text-[#e7c9c4]">
            KEUANGAN TERARAH
          </p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight">
            Kelola uang hari ini,
            <br />
            wujudkan impian esok hari.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-[#f7ecea]/80">
            Satu tempat untuk pencatatan pengeluaran, pemasukan, anggaran, tabungan, dan laporan
            keuangan Anda. Semua data tersimpan aman dan terarah.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { icon: "◈", title: "Ringkasan", text: "Posisi keuangan sekilas" },
              { icon: "◎", title: "Anggaran", text: "Pengeluaran terkendali" },
              { icon: "◇", title: "Tabungan", text: "Target lebih dekat" },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-white/15 bg-white/8 p-4 backdrop-blur">
                <span className="text-2xl text-[#e7c9c4]">{item.icon}</span>
                <p className="mt-2 text-sm font-semibold">{item.title}</p>
                <p className="mt-1 text-[11px] leading-snug text-[#f7ecea]/65">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-3 text-[11px] text-[#f0d9d5]/70">
          <span className="h-px w-10 bg-white/25" />
          <span>Keuangan Terarah, Hidup Lebih Bermakna.</span>
          <span className="h-px flex-1 bg-white/10" />
          <span>© {new Date().getFullYear()} JANVÉRA</span>
        </div>
      </section>

      {/* Panel form */}
      <section className="flex items-center justify-center bg-[radial-gradient(ellipse_at_top,#f3e3e1_0%,#fbf7f6_48%,#fbf7f6_100%)] px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center lg:hidden">
            <div className="mx-auto inline-flex rounded-3xl bg-white p-2 shadow-lg shadow-[#6f1d2a]/10 ring-1 ring-[#eadfdd]">
              <JanveraLogoMark className="h-14 w-14" priority />
            </div>
            <p className="mt-3 text-xl font-bold tracking-[0.18em] text-[#6f1d2a]">JANVÉRA</p>
          </div>

          <div className="janvera-card p-7 sm:p-8">
            <h1 className="text-2xl font-semibold text-[#2a1f1f]">Selamat Datang Kembali!</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#7a6a6a]">
              Kelola keuanganmu dengan lebih terarah bersama JANVÉRA.
            </p>

            {localMode && (
              <div className="mt-5 rounded-xl border border-[#ecd9b8] bg-[#fffaf0] p-3 text-xs leading-relaxed text-[#7a5a2a]">
                Supabase belum siap. Tombol <strong>Coba Akun Demo</strong> akan membuka mode lokal
                dengan data contoh yang tersimpan di browser ini.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="janvera-label">Email</label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="janvera-input"
                  placeholder="nama@email.com"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="janvera-label">Password</label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="janvera-input !pr-20"
                    placeholder="Masukkan password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#8f2436]"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  >
                    {showPassword ? "Sembunyi" : "Lihat"}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="flex cursor-pointer items-center gap-2 text-[#6a5a5a]">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 accent-[#8f2436]"
                  />
                  Ingat saya
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={sendingReset}
                  className="font-semibold text-[#8f2436] underline decoration-[#d8b0aa] disabled:opacity-60"
                >
                  {sendingReset ? "Mengirim..." : "Lupa password?"}
                </button>
              </div>

              {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              {notice && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

              <button type="submit" disabled={loading} className="janvera-btn-primary w-full !py-3">
                {loading ? "Memeriksa akun..." : "Masuk"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] text-[#9a8a8a]">
              <span className="h-px flex-1 bg-[#eadfdd]" />
              atau
              <span className="h-px flex-1 bg-[#eadfdd]" />
            </div>

            <form action={demoSignIn}>
              <button type="submit" className="janvera-btn-secondary w-full !py-3">
                Coba Akun Demo
              </button>
            </form>
            <p className="mt-2 text-center text-[11px] text-[#9a8a8a]">
              demo@janvera.test · JanveraDemo2026!
            </p>

            <p className="mt-6 text-center text-sm text-[#7a6a6a]">
              Belum punya akun?{" "}
              <Link href="/daftar" className="font-semibold text-[#6f1d2a] underline decoration-[#d8b0aa]">
                Daftar
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
