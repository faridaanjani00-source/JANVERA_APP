"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { updateProfile } from "@/lib/actions/profile";
import { AVATARS, AVATAR_GROUPS, DEFAULT_AVATAR_ID } from "@/components/brand/avatars";
import { AvatarView, writeLocalAvatar } from "@/components/brand/AvatarView";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";
import type { Profile } from "@/lib/janvera";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

async function compressImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gambar gagal dibaca."));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Format gambar tidak didukung."));
    img.src = dataUrl;
  });
  const size = 192;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pengolahan gambar.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  const side = Math.min(image.width, image.height);
  const sx = (image.width - side) / 2;
  const sy = (image.height - side) / 2;
  ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);
  const output = canvas.toDataURL("image/jpeg", 0.78);
  if (output.length > 260_000) throw new Error("Foto terlalu besar setelah dikompresi. Coba gambar lain.");
  return output;
}

type ProfileManagerProps = {
  profile: Profile;
  email: string;
  userId: string;
  localMode: boolean;
};

export function ProfileManager({ profile, email, userId, localMode }: ProfileManagerProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState(profile.full_name);
  const [avatarId, setAvatarId] = useState(profile.avatar_id || DEFAULT_AVATAR_ID);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function selectAvatar(id: string) {
    setAvatarId(id);
    setAvatarUrl(null);
    setError(null);
    setMessage(null);
  }

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    setError(null);
    setMessage(null);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Ukuran foto maksimal 5MB.");
      return;
    }
    try {
      const compressed = await compressImage(file);
      setAvatarUrl(compressed);
      setMessage("Foto siap. Klik Simpan untuk menyimpan perubahan.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Foto gagal diproses.");
    }
  }

  function cancel() {
    setFullName(profile.full_name);
    setAvatarId(profile.avatar_id || DEFAULT_AVATAR_ID);
    setAvatarUrl(profile.avatar_url);
    setError(null);
    setMessage(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function save() {
    setSaving(true);
    setError(null);
    setMessage(null);
    const res = await updateProfile({ full_name: fullName, avatar_id: avatarId, avatar_url: avatarUrl });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (localMode) writeLocalAvatar(userId, avatarUrl);
    setMessage("Profil dan avatar berhasil disimpan.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="janvera-card p-5">
        <div className="flex items-center gap-4">
          <AvatarView
            avatarId={avatarId}
            avatarUrl={avatarUrl}
            userId={localMode ? userId : undefined}
            className="h-20 w-20 rounded-full bg-[#f7e8e5] ring-2 ring-[#c8a96a]/60"
            emojiClassName="text-4xl"
          />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-[#2a1f1f]">
              {fullName || "Pengguna JANVÉRA"}
            </p>
            <p className="truncate text-sm text-[#7a6a6a]">{email}</p>
            <p className="mt-1 text-xs text-[#8f2436]">Preview avatar Anda</p>
          </div>
        </div>
      </div>

      <div className="janvera-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#2a1f1f]">Pilih Avatar</h2>
            <p className="mt-1 text-sm text-[#7a6a6a]">
              Pilih karakter favorit atau unggah foto Anda sendiri. Tersimpan khusus untuk akun ini.
            </p>
          </div>
          <button
            type="button"
            onClick={() => selectAvatar(DEFAULT_AVATAR_ID)}
            className="janvera-btn-secondary !px-3 !py-1.5 !text-xs"
          >
            Kembali ke default
          </button>
        </div>

        <div className="mt-5 space-y-8">
          {AVATAR_GROUPS.map((group) => {
            const options = AVATARS.filter((a) => a.group === group.id);
            return (
              <section key={group.id}>
                <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="h-5 w-1 rounded-full bg-[#8f2436]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#2a1f1f]">{group.title}</h3>
                  <span className="rounded-full bg-[#f8ecea] px-2.5 py-0.5 text-[11px] font-medium text-[#8f2436]">
                    {group.subtitle}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {options.map((a) => {
                    const selected = avatarId === a.id && !avatarUrl;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        aria-pressed={selected}
                        title={`${a.name}${a.label ? ` — ${a.label}` : ""}`}
                        onClick={() => selectAvatar(a.id)}
                        className={`group relative overflow-hidden rounded-2xl border p-3 text-center transition-all duration-300 ${
                          selected
                            ? "border-[#8f2436] bg-[#fff7f6] shadow-[0_10px_28px_rgba(143,36,54,0.14)] ring-2 ring-[#8f2436]/20"
                            : "border-[#eadfdd] bg-white shadow-sm hover:-translate-y-1 hover:border-[#d8b0aa] hover:shadow-[0_12px_28px_rgba(111,29,42,0.10)]"
                        }`}
                      >
                        {selected && (
                          <span className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#8f2436] text-[12px] font-bold text-white shadow-md">
                            ✓
                          </span>
                        )}
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[linear-gradient(145deg,#fff1ef_0%,#f0c9c5_100%)] p-0.5 ring-1 ring-black/5 transition-transform duration-300 group-hover:scale-105 sm:h-20 sm:w-20">
                          <AvatarView
                            avatarId={a.id}
                            avatarUrl={null}
                            className="h-full w-full rounded-full bg-[#f7e8e5]"
                            emojiClassName="text-3xl sm:text-4xl"
                          />
                        </div>
                        <span className="mt-2.5 block truncate text-xs font-semibold text-[#2a1f1f]">{a.name}</span>
                        {a.label && (
                          <span className="mt-0.5 block truncate text-[10px] font-medium uppercase tracking-wide text-[#9a7a7a]">
                            {a.label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-6 rounded-2xl border border-dashed border-[#dccfcc] bg-[#fdfaf9] p-4">
          <label className="janvera-label">Unggah foto sendiri</label>
          <p className="mb-2 text-xs text-[#8a7a7a]">
            JPG, PNG, atau WEBP · maksimal 5MB · foto akan dipotong persegi dan dikompresi otomatis.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onFile}
            className="block w-full text-sm text-[#4a3a3a] file:mr-3 file:rounded-xl file:border-0 file:bg-[#f6ecea] file:px-3 file:py-2 file:text-sm file:font-medium file:text-[#6f1d2a]"
          />
          {avatarUrl && (
            <button
              type="button"
              onClick={() => { setAvatarUrl(null); if (fileRef.current) fileRef.current.value = ""; }}
              className="mt-2 text-xs font-medium text-[#8f2436] underline"
            >
              Hapus foto, gunakan avatar karakter
            </button>
          )}
        </div>
      </div>

      <div className="janvera-card space-y-4 p-5">
        <h2 className="text-base font-semibold text-[#2a1f1f]">Informasi Profil</h2>
        <div>
          <label className="janvera-label" htmlFor="profile-name">Nama lengkap</label>
          <input
            id="profile-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="janvera-input"
            maxLength={80}
          />
        </div>
        <div className="rounded-xl bg-[#fbf6f5] p-3 text-sm text-[#6a5a5a]">
          <span className="font-medium text-[#4a3a3a]">Email:</span> {email}
        </div>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {message && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={save} disabled={saving} className="janvera-btn-primary">
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
          <button type="button" onClick={cancel} disabled={saving} className="janvera-btn-secondary">
            Batal
          </button>
        </div>
      </div>

      <div className="janvera-card p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#6f1d2a] p-2"><JanveraLogoMark className="h-8 w-8" /></div>
          <div>
            <p className="font-semibold tracking-[0.12em] text-[#6f1d2a]">JANVÉRA</p>
            <p className="text-sm text-[#7a6a6a]">Keuangan Terarah, Hidup Lebih Bermakna.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
