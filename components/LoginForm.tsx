"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendlyAuthError, isEmailNotConfirmedError } from "@/lib/auth-error";
import { demoSignIn } from "@/lib/actions/demo";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";

const RESEND_COOLDOWN_SEC = 60;

type LoginFormProps = {
  localMode?: boolean;
  verified?: boolean;
  verifyError?: "expired" | "invalid" | null;
  unverified?: boolean;
  oauthError?: "cancelled" | "failed" | null;
};

export function LoginForm({
  verified = false,
  verifyError = null,
  unverified = false,
  oauthError = null,
}: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(
    verifyError === "expired"
      ? "Tautan verifikasi sudah kedaluwarsa. Masukkan email Anda lalu kirim ulang email verifikasi."
      : verifyError === "invalid"
        ? "Tautan verifikasi tidak valid. Silakan kirim ulang email verifikasi."
        : unverified
          ? "Akun Anda belum diverifikasi. Silakan cek email Anda terlebih dahulu sebelum masuk."
          : oauthError === "failed"
            ? "Login Google gagal diproses. Pastikan Google Provider dan alamat redirect sudah dikonfigurasi di Supabase."
            : oauthError === "cancelled"
              ? "Login Google dibatalkan. Anda dapat mencoba lagi atau masuk dengan email dan password."
              : null,
  );
  const [notice, setNotice] = useState<string | null>(
    verified
      ? "Email Anda berhasil diverifikasi! Silakan masuk untuk menggunakan akun JANVÉRA."
      : null,
  );
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  // Kirim ulang verifikasi email
  const [needsResend, setNeedsResend] = useState(
    Boolean(verifyError || unverified),
  );
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setNeedsResend(false);

    const normalizedEmail = email.trim().toLowerCase();
    setLoading(true);
    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    setLoading(false);

    if (signInError) {
      if (isEmailNotConfirmedError(signInError.message)) {
        setNeedsResend(true);
      }
      setError(friendlyAuthError(signInError.message));
      return;
    }

    // Pastikan pengguna belum terverifikasi tidak dapat masuk ke aplikasi
    if (data.user && !data.user.email_confirmed_at) {
      await supabase.auth.signOut({ scope: "local" });
      setNeedsResend(true);
      setError(
        "Email Anda belum diverifikasi. Silakan periksa email Anda dan klik tautan verifikasi sebelum masuk.",
      );
      return;
    }

    try {
      if (remember) window.localStorage.setItem("janvera_remember_email", normalizedEmail);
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
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError("Masukkan email Anda terlebih dahulu, lalu klik Lupa password.");
      return;
    }
    setSendingReset(true);
    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: getAuthRedirectUrl("/auth/callback?type=recovery&next=/reset-password"),
    });
    setSendingReset(false);
    if (resetError) setError(friendlyAuthError(resetError.message));
    else setNotice("Tautan penggantian password telah dikirim ke email Anda.");
  }

  async function handleGoogleSignIn() {
    setError(null);
    setNotice(null);
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: getAuthRedirectUrl("/auth/callback?next=/ringkasan"),
        },
      });
      if (!oauthError) return;
      setGoogleLoading(false);
      setError(friendlyAuthError(oauthError.message));
    } catch (error) {
      setGoogleLoading(false);
      setError(error instanceof Error ? error.message : "URL callback Google tidak dapat dibuat.");
    }
  }

  async function handleResendVerification() {
    const normalizedEmail = email.trim().toLowerCase();
    setError(null);
    setNotice(null);
    if (!normalizedEmail) {
      setError("Masukkan alamat email yang Anda daftarkan terlebih dahulu.");
      return;
    }
    if (cooldown > 0) return;

    setResending(true);
    const supabase = createClient();
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: normalizedEmail,
      options: {
        emailRedirectTo: getAuthRedirectUrl("/auth/callback?type=signup"),
      },
    });
    setResending(false);

    if (resendError) {
      setError(friendlyAuthError(resendError.message));
      return;
    }

    setCooldown(RESEND_COOLDOWN_SEC);
    setNotice(
      `Email verifikasi telah dikirim ulang ke ${normalizedEmail}. Periksa kotak masuk atau folder Spam Anda.`,
    );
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
                  onClick={() => void handleForgotPassword()}
                  disabled={sendingReset}
                  className="font-semibold text-[#8f2436] underline decoration-[#d8b0aa] disabled:opacity-60"
                >
                  {sendingReset ? "Mengirim..." : "Lupa password?"}
                </button>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                  {notice}
                </p>
              )}

              <button type="submit" disabled={loading} className="janvera-btn-primary w-full !py-3">
                {loading ? "Memeriksa akun..." : "Masuk"}
              </button>
            </form>

            {needsResend && (
              <div className="mt-4 rounded-2xl border border-[#eadfdd] bg-[#fbf7f6] p-3.5 text-center">
                <p className="text-xs text-[#6a5a5a]">
                  Belum menerima email verifikasi akun JANVÉRA?
                </p>
                <button
                  type="button"
                  disabled={resending || cooldown > 0}
                  onClick={() => void handleResendVerification()}
                  className="janvera-btn-secondary mt-2.5 w-full !py-2 !text-xs disabled:opacity-60"
                >
                  {resending
                    ? "Mengirim ulang..."
                    : cooldown > 0
                      ? `Kirim ulang dalam ${cooldown} detik`
                      : "Kirim Ulang Email Verifikasi"}
                </button>
              </div>
            )}

            <div className="my-5 flex items-center gap-3 text-[11px] text-[#9a8a8a]">
              <span className="h-px flex-1 bg-[#eadfdd]" />
              atau
              <span className="h-px flex-1 bg-[#eadfdd]" />
            </div>

            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={googleLoading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#dccfcc] bg-white px-4 py-3 text-sm font-semibold text-[#4a3a3a] transition hover:bg-[#fbf7f6] disabled:opacity-60"
            >
              <span className="text-base font-bold text-[#4285f4]">G</span>
              {googleLoading ? "Menghubungkan Google..." : "Masuk dengan Google"}
            </button>

            <form action={demoSignIn}>
              <button type="submit" className="janvera-btn-secondary mt-2 w-full !py-3">
                Coba Akun Demo
              </button>
            </form>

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
