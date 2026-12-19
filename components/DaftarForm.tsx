"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendlyAuthError, isEmailSendFailureError } from "@/lib/auth-error";
import { demoSignIn } from "@/lib/actions/demo";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";

const RESEND_COOLDOWN_SEC = 60;

export function DaftarForm({}: { localMode?: boolean }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // State verifikasi & kirim ulang email
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);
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
    setResendError(null);
    setResendSuccess(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!fullName.trim()) {
      setError("Nama lengkap wajib diisi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Format alamat email tidak valid.");
      return;
    }
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak sama.");
      return;
    }
    if (!agreed) {
      setError("Setujui ketentuan penggunaan terlebih dahulu.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const emailRedirectTo = getAuthRedirectUrl("/auth/callback?type=signup");

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        emailRedirectTo,
        data: { full_name: fullName.trim() },
      },
    });
    setLoading(false);

    if (signUpError) {
      if (isEmailSendFailureError(signUpError.message)) {
        setPendingEmail(normalizedEmail);
      }
      setError(friendlyAuthError(signUpError.message));
      return;
    }

    // Jika identitas kosong, email sudah pernah terdaftar (proteksi enumerasi email Supabase)
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setPendingEmail(normalizedEmail);
      setError(
        "Email ini sudah terdaftar. Jika belum melakukan verifikasi, silakan tekan tombol Kirim Ulang Email Verifikasi di bawah atau masuk melalui halaman Login.",
      );
      return;
    }

    // Hanya masuk otomatis jika email memang sudah terverifikasi
    if (data.session && data.user?.email_confirmed_at) {
      router.push("/ringkasan");
      router.refresh();
      return;
    }

    // Pastikan sesi sementara tidak dianggap login penuh sebelum verifikasi email
    if (data.session && !data.user?.email_confirmed_at) {
      await supabase.auth.signOut({ scope: "local" });
    }

    setPendingEmail(normalizedEmail);
    setCooldown(RESEND_COOLDOWN_SEC);
    setNotice(
      "Pendaftaran berhasil! Silakan periksa email Anda untuk melakukan verifikasi akun JANVERA.",
    );
  }

  async function handleResendVerification() {
    const targetEmail = (pendingEmail || email).trim().toLowerCase();
    setResendError(null);
    setResendSuccess(null);

    if (!targetEmail) {
      setResendError("Masukkan alamat email Anda terlebih dahulu.");
      return;
    }
    if (cooldown > 0) return;

    setResending(true);
    const supabase = createClient();
    const { error: resendErr } = await supabase.auth.resend({
      type: "signup",
      email: targetEmail,
      options: {
        emailRedirectTo: getAuthRedirectUrl("/auth/callback?type=signup"),
      },
    });
    setResending(false);

    if (resendErr) {
      setResendError(friendlyAuthError(resendErr.message));
      return;
    }

    setCooldown(RESEND_COOLDOWN_SEC);
    setResendSuccess(
      `Email verifikasi berhasil dikirim ulang ke ${targetEmail}. Periksa kotak masuk atau folder Spam Anda.`,
    );
  }

  async function handleGoogleSignUp() {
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

  return (
    <div className="grid min-h-screen lg:grid-cols-[0.95fr_1.05fr]">
      <section className="flex items-center justify-center bg-[radial-gradient(ellipse_at_top,#f3e3e1_0%,#fbf7f6_48%,#fbf7f6_100%)] px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center lg:hidden">
            <div className="mx-auto inline-flex rounded-3xl bg-white p-2 shadow-lg shadow-[#6f1d2a]/10 ring-1 ring-[#eadfdd]">
              <JanveraLogoMark className="h-14 w-14" priority />
            </div>
            <p className="mt-3 text-xl font-bold tracking-[0.18em] text-[#6f1d2a]">JANVÉRA</p>
          </div>

          <div className="janvera-card p-7 sm:p-8">
            <h1 className="text-2xl font-semibold text-[#2a1f1f]">Buat Akun Baru</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#7a6a6a]">
              Mulai perjalanan keuangan yang lebih terarah bersama JANVÉRA.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="daftar-nama" className="janvera-label">Nama lengkap</label>
                <input
                  id="daftar-nama"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="janvera-input"
                  placeholder="Nama lengkap Anda"
                />
              </div>
              <div>
                <label htmlFor="daftar-email" className="janvera-label">Email</label>
                <input
                  id="daftar-email"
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
                <label htmlFor="daftar-password" className="janvera-label">Password</label>
                <div className="relative">
                  <input
                    id="daftar-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="janvera-input !pr-20"
                    placeholder="Minimal 8 karakter"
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
              <div>
                <label htmlFor="daftar-konfirmasi" className="janvera-label">Konfirmasi password</label>
                <input
                  id="daftar-konfirmasi"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="janvera-input"
                  placeholder="Ulangi password"
                />
              </div>
              <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-[#6a5a5a]">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#8f2436]"
                />
                <span>
                  Saya menyetujui penggunaan JANVÉRA untuk mencatat data keuangan saya secara bertanggung jawab.
                </span>
              </label>

              {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              {notice && (
                <div role="status" className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
                  <p className="font-medium">{notice}</p>
                  <p className="text-xs text-emerald-700/90">
                    Jika email belum terlihat di kotak masuk, periksa folder <strong>Spam/Junk</strong> atau kirim ulang tautan verifikasi di bawah ini.
                  </p>
                </div>
              )}

              <button type="submit" disabled={loading} className="janvera-btn-primary w-full !py-3">
                {loading ? "Membuat akun..." : "Daftar"}
              </button>
            </form>

            {pendingEmail && (
              <div className="mt-4 rounded-2xl border border-[#eadfdd] bg-[#fbf7f6] p-4">
                <p className="text-xs font-medium text-[#4a3a3a]">
                  Belum menerima email verifikasi untuk <span className="font-semibold">{pendingEmail}</span>?
                </p>
                {resendError && (
                  <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-2 text-xs text-red-700">
                    {resendError}
                  </p>
                )}
                {resendSuccess && (
                  <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs text-emerald-700">
                    {resendSuccess}
                  </p>
                )}
                <button
                  type="button"
                  disabled={resending || cooldown > 0}
                  onClick={() => void handleResendVerification()}
                  className="janvera-btn-secondary mt-3 w-full !py-2 !text-xs disabled:opacity-60"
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
              onClick={() => void handleGoogleSignUp()}
              disabled={googleLoading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#dccfcc] bg-white px-4 py-3 text-sm font-semibold text-[#4a3a3a] transition hover:bg-[#fbf7f6] disabled:opacity-60"
            >
              <span className="text-base font-bold text-[#4285f4]">G</span>
              {googleLoading ? "Menghubungkan Google..." : "Daftar dengan Google"}
            </button>

            <form action={demoSignIn}>
              <button type="submit" className="janvera-btn-secondary mt-2 w-full !py-3">Coba Akun Demo</button>
            </form>

            <p className="mt-6 text-center text-sm text-[#7a6a6a]">
              Sudah punya akun?{" "}
              <Link href="/login" className="font-semibold text-[#6f1d2a] underline decoration-[#d8b0aa]">
                Masuk
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="relative hidden overflow-hidden bg-[linear-gradient(150deg,#6f1d2a_0%,#5a1622_48%,#3f0e17_100%)] px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full bg-[#d9887a]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-[#c8a96a]/10 blur-3xl" />

        <div className="relative flex items-center justify-end gap-4">
          <div className="text-right">
            <p className="text-2xl font-semibold tracking-[0.2em]">JANVÉRA</p>
            <p className="text-[10px] font-medium tracking-[0.24em] text-[#f0d9d5]/85">
              PERSONAL FINANCE MANAGER
            </p>
          </div>
          <div className="rounded-3xl bg-white p-2 shadow-xl shadow-black/10">
            <JanveraLogoMark className="h-16 w-16" priority />
          </div>
        </div>

        <div className="relative max-w-lg lg:ml-auto">
          <p className="text-xs font-semibold tracking-[0.28em] text-[#e7c9c4]">MULAI HARI INI</p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight">
            Keuangan Terarah,
            <br />
            Hidup Lebih Bermakna.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-[#f7ecea]/80">
            Catat setiap pemasukan dan pengeluaran, atur anggaran bulanan, dan pantau target tabungan
            dalam satu aplikasi yang dibuat untuk Anda.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {["Pencatatan harian", "Anggaran bulanan", "Laporan real-time"].map((text) => (
              <span key={text} className="rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs text-[#f7ecea]/85">
                {text}
              </span>
            ))}
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-3 text-[11px] text-[#f0d9d5]/70">
          <span className="h-px w-10 bg-white/25" />
          <span>Kelola uang hari ini, wujudkan impian esok hari.</span>
          <span className="h-px flex-1 bg-white/10" />
          <span>© {new Date().getFullYear()} JANVÉRA</span>
        </div>
      </section>
    </div>
  );
}
