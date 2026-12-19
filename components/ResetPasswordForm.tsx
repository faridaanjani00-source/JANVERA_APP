"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/auth-error";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password.length < 8) { setError("Password minimal 8 karakter."); return; }
    if (password !== confirmPassword) { setError("Konfirmasi password tidak sama."); return; }
    setLoading(true);
    const { error: updateError } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (updateError) { setError(friendlyAuthError(updateError.message)); return; }
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,#f3e3e1_0%,#fbf7f6_48%,#fbf7f6_100%)] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto inline-flex rounded-3xl bg-white p-2 shadow-lg shadow-[#6f1d2a]/10 ring-1 ring-[#eadfdd]">
            <JanveraLogoMark className="h-14 w-14" priority />
          </div>
          <p className="mt-3 text-xl font-bold tracking-[0.18em] text-[#6f1d2a]">JANVÉRA</p>
        </div>
        <div className="janvera-card p-7 sm:p-8">
          <h1 className="text-2xl font-semibold text-[#2a1f1f]">Ganti Password</h1>
          <p className="mt-2 text-sm text-[#7a6a6a]">
            Masukkan password baru Anda setelah membuka tautan dari email.
          </p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-password" className="janvera-label">Password baru</label>
              <input id="reset-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="janvera-input" />
            </div>
            <div>
              <label htmlFor="reset-confirm" className="janvera-label">Konfirmasi password</label>
              <input id="reset-confirm" type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="janvera-input" />
            </div>
            {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={loading} className="janvera-btn-primary w-full !py-3">
              {loading ? "Menyimpan..." : "Simpan Password"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-[#7a6a6a]">
            <Link href="/login" className="font-semibold text-[#6f1d2a] underline">Kembali ke masuk</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
