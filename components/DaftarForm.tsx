"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/auth-error";
import { demoSignIn } from "@/lib/actions/demo";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";

export function DaftarForm({ localMode }: { localMode: boolean }) {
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!fullName.trim()) { setError("Nama lengkap wajib diisi."); return; }
    if (password.length < 8) { setError("Password minimal 8 karakter."); return; }
    if (password !== confirmPassword) { setError("Konfirmasi password tidak sama."); return; }
    if (!agreed) { setError("Setujui ketentuan penggunaan terlebih dahulu."); return; }

    setLoading(true);
    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/ringkasan`,
        data: { full_name: fullName.trim() },
      },
    });
    setLoading(false);
    if (signUpError) { setError(friendlyAuthError(signUpError.message)); return; }
    if (data.session) { router.push("/ringkasan"); router.refresh(); return; }
    setNotice("Akun berhasil dibuat. Cek email Anda untuk konfirmasi, lalu masuk.");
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

            {localMode && (
              <div className="mt-5 rounded-xl border border-[#ecd9b8] bg-[#fffaf0] p-3 text-xs leading-relaxed text-[#7a5a2a]">
                Pendaftaran Supabase belum tersedia. Gunakan tombol <strong>Coba Akun Demo</strong> untuk menjelajahi aplikasi.
              </div>
            )}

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

              {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              {notice && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

              <button type="submit" disabled={loading} className="janvera-btn-primary w-full !py-3">
                {loading ? "Membuat akun..." : "Daftar"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] text-[#9a8a8a]">
              <span className="h-px flex-1 bg-[#eadfdd]" />
              atau
              <span className="h-px flex-1 bg-[#eadfdd]" />
            </div>

            <form action={demoSignIn}>
              <button type="submit" className="janvera-btn-secondary w-full !py-3">Coba Akun Demo</button>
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
