"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";
import { createClient } from "@/lib/supabase/server";
import { isLocalMode } from "@/lib/runtime-mode";
import { getCurrentUser } from "@/lib/auth";
import { readDemoState, writeDemoState } from "@/lib/demo-state";
import { friendlyAuthError } from "@/lib/auth-error";
import type { ActionResult } from "@/lib/actions/types";
import type {
  AccentPreference,
  GenderOption,
  LanguagePreference,
  ThemePreference,
} from "@/lib/janvera";

function sanitizeDbError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("does not exist") || lower.includes("schema cache") || lower.includes("column")) {
    return "Pembaruan profil belum dapat disimpan sepenuhnya. Silakan coba lagi beberapa saat.";
  }
  if (lower.includes("network") || lower.includes("fetch")) {
    return "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";
  }
  return "Perubahan belum dapat disimpan. Silakan coba kembali.";
}

const VALID_THEMES: ThemePreference[] = ["light", "dark", "system"];
const VALID_ACCENTS: AccentPreference[] = ["burgundy", "dusty-rose", "soft-pink", "soft-peach", "cream"];
const VALID_LANGS: LanguagePreference[] = ["id", "en"];
const VALID_GENDERS: GenderOption[] = ["female", "male", "other"];

function isMissingColumnError(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes("column") || lower.includes("schema cache");
}

export async function updateProfile(input: {
  full_name?: string;
  avatar_id?: string;
  avatar_url?: string | null;
  tagline?: string | null;
  phone?: string | null;
  birth_date?: string | null;
  gender?: GenderOption | null;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const patch: Record<string, unknown> = {
    id: user.id,
    updated_at: new Date().toISOString(),
  };

  if (typeof input.full_name === "string") {
    const cleaned = input.full_name.trim().slice(0, 80);
    if (!cleaned) return { ok: false, error: "Nama lengkap wajib diisi." };
    patch.full_name = cleaned;
  }
  if (typeof input.avatar_id === "string") {
    patch.avatar_id = input.avatar_id.trim().slice(0, 60) || "coin";
  }
  if (input.avatar_url !== undefined) {
    patch.avatar_url = input.avatar_url ? input.avatar_url.slice(0, 2_000_000) : null;
  }
  if (input.tagline !== undefined) {
    patch.tagline = input.tagline?.trim().slice(0, 120) || null;
  }
  if (input.phone !== undefined) {
    const phone = input.phone?.trim().slice(0, 25) || null;
    if (phone && !/^[0-9+\-\s()]{6,25}$/.test(phone)) {
      return { ok: false, error: "Format nomor telepon tidak valid." };
    }
    patch.phone = phone;
  }
  if (input.birth_date !== undefined) {
    const bd = input.birth_date?.trim() || null;
    if (bd && !/^\d{4}-\d{2}-\d{2}$/.test(bd)) {
      return { ok: false, error: "Format tanggal lahir tidak valid." };
    }
    patch.birth_date = bd;
  }
  if (input.gender !== undefined) {
    if (input.gender !== null && !VALID_GENDERS.includes(input.gender)) {
      return { ok: false, error: "Pilihan jenis kelamin tidak valid." };
    }
    patch.gender = input.gender;
  }

  if (await isLocalMode()) {
    const s = await readDemoState();
    s.profile = { ...s.profile, ...patch, id: user.id };
    await writeDemoState(s);
    revalidatePath("/", "layout");
    return { ok: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").upsert(patch);
  if (error) {
    if (isMissingColumnError(error.message)) {
      const legacyPatch: Record<string, unknown> = {
        id: user.id,
        updated_at: new Date().toISOString(),
      };
      if (patch.full_name !== undefined) legacyPatch.full_name = patch.full_name;
      if (patch.avatar_id !== undefined) legacyPatch.avatar_id = patch.avatar_id;
      if (patch.avatar_url !== undefined) legacyPatch.avatar_url = patch.avatar_url;
      if (patch.tagline !== undefined) legacyPatch.tagline = patch.tagline;
      const retry = await supabase.from("profiles").upsert(legacyPatch);
      if (retry.error) return { ok: false, error: sanitizeDbError(retry.error.message) };
      revalidatePath("/", "layout");
      return { ok: true };
    }
    return { ok: false, error: sanitizeDbError(error.message) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function uploadAvatarFile(
  formData: FormData,
): Promise<{ ok: true; url: string; storedInCloud: boolean } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "Pilih berkas gambar terlebih dahulu." };
  }
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    return { ok: false, error: "Format foto harus JPG, PNG, atau WEBP." };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: "Ukuran foto maksimal 5MB." };
  }

  if (await isLocalMode()) {
    return { ok: false, error: "LOCAL_FALLBACK" };
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${user.id}/avatar-${Date.now()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabase = await createClient();
  const { error: uploadError } = await supabase.storage
    .from("janvera-avatars")
    .upload(path, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    return { ok: false, error: "LOCAL_FALLBACK" };
  }

  const { data } = supabase.storage.from("janvera-avatars").getPublicUrl(path);
  return { ok: true, url: data.publicUrl, storedInCloud: true };
}

export async function updatePreferences(input: {
  theme?: ThemePreference;
  accent?: AccentPreference;
  language?: LanguagePreference;
  notif_app?: boolean;
  notif_bills?: boolean;
  notif_budget?: boolean;
  notif_recurring?: boolean;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const patch: Record<string, unknown> = {
    id: user.id,
    updated_at: new Date().toISOString(),
  };

  if (input.theme !== undefined) {
    if (!VALID_THEMES.includes(input.theme)) return { ok: false, error: "Tema tidak valid." };
    patch.theme = input.theme;
  }
  if (input.accent !== undefined) {
    if (!VALID_ACCENTS.includes(input.accent)) return { ok: false, error: "Warna aksen tidak valid." };
    patch.accent = input.accent;
  }
  if (input.language !== undefined) {
    if (!VALID_LANGS.includes(input.language)) return { ok: false, error: "Bahasa tidak valid." };
    patch.language = input.language;
  }
  if (typeof input.notif_app === "boolean") patch.notif_app = input.notif_app;
  if (typeof input.notif_bills === "boolean") patch.notif_bills = input.notif_bills;
  if (typeof input.notif_budget === "boolean") patch.notif_budget = input.notif_budget;
  if (typeof input.notif_recurring === "boolean") patch.notif_recurring = input.notif_recurring;

  if (await isLocalMode()) {
    const s = await readDemoState();
    s.profile = { ...s.profile, ...patch, id: user.id };
    await writeDemoState(s);
    revalidatePath("/", "layout");
    return { ok: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").upsert(patch);
  if (error) {
    if (isMissingColumnError(error.message)) {
      return { ok: true };
    }
    return { ok: false, error: sanitizeDbError(error.message) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  if (!input.currentPassword) {
    return { ok: false, error: "Kata sandi lama wajib diisi." };
  }
  if (input.newPassword.length < 8) {
    return { ok: false, error: "Kata sandi baru minimal 8 karakter." };
  }
  if (input.newPassword !== input.confirmPassword) {
    return { ok: false, error: "Konfirmasi kata sandi baru tidak cocok." };
  }
  if (input.currentPassword === input.newPassword) {
    return { ok: false, error: "Kata sandi baru harus berbeda dari kata sandi lama." };
  }

  if (await isLocalMode()) {
    return {
      ok: false,
      error: "Perubahan kata sandi hanya tersedia untuk akun terdaftar yang aktif.",
    };
  }

  if (!user.email) {
    return { ok: false, error: "Email akun tidak ditemukan." };
  }

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: input.currentPassword,
  });
  if (verifyError) {
    return { ok: false, error: "Kata sandi lama yang Anda masukkan tidak sesuai." };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: input.newPassword,
  });
  if (updateError) {
    return { ok: false, error: friendlyAuthError(updateError.message) };
  }

  return { ok: true };
}

export async function changeEmail(input: {
  newEmail: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const newEmail = input.newEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    return { ok: false, error: "Format alamat email tidak valid." };
  }
  if (user.email && newEmail === user.email.toLowerCase()) {
    return { ok: false, error: "Alamat email baru harus berbeda dari email aktif saat ini." };
  }

  if (await isLocalMode()) {
    return {
      ok: false,
      error: "Perubahan alamat email hanya tersedia untuk akun terdaftar yang aktif.",
    };
  }

  const hdrs = await headers();
  const origin = hdrs.get("origin") ?? undefined;
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser(
    { email: newEmail },
    { emailRedirectTo: getAuthRedirectUrl("/auth/callback?type=email_change&next=/pengaturan", origin) },
  );
  if (error) {
    return { ok: false, error: friendlyAuthError(error.message) };
  }

  return { ok: true };
}

export async function signOutOtherSessions(): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  if (await isLocalMode()) {
    return { ok: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) {
    return { ok: false, error: friendlyAuthError(error.message) };
  }
  return { ok: true };
}

export async function requestAccountDeletion(input: {
  confirmationText: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const normalized = input.confirmationText.trim().toUpperCase();
  if (normalized !== "HAPUS AKUN" && normalized !== "DELETE ACCOUNT") {
    return {
      ok: false,
      error: "Ketik HAPUS AKUN dengan benar untuk mengonfirmasi permintaan.",
    };
  }

  const requestedAt = new Date().toISOString();

  if (await isLocalMode()) {
    const s = await readDemoState();
    s.profile = { ...s.profile, deletion_requested_at: requestedAt, id: user.id };
    await writeDemoState(s);
    revalidatePath("/", "layout");
    return { ok: true };
  }

  const supabase = await createClient();
  const { error: rpcError } = await supabase.rpc("request_my_account_deletion");
  if (rpcError) {
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ deletion_requested_at: requestedAt, updated_at: requestedAt })
      .eq("id", user.id);
    if (updateError && !isMissingColumnError(updateError.message)) {
      return { ok: false, error: sanitizeDbError(updateError.message) };
    }
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
