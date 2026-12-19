"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { updateProfile, uploadAvatarFile } from "@/lib/actions/profile";
import { AVATARS, DEFAULT_AVATAR_ID } from "@/components/brand/avatars";
import { AvatarView, writeLocalAvatar } from "@/components/brand/AvatarView";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";
import { usePreferences } from "@/components/PreferencesProvider";
import { Modal } from "@/components/ui/Modal";
import {
  ArrowLeftIcon,
  CalendarIcon,
  CameraIcon,
  CheckIcon,
  ChevronRightIcon,
  GenderIcon,
  InfoIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  SettingsIcon,
  UserIcon,
  WalletIllustration,
} from "@/components/ui/JanveraIcons";
import type { GenderOption, Profile } from "@/lib/janvera";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

async function compressImage(file: File): Promise<{ dataUrl: string; blob: Blob }> {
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
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Peramban tidak mendukung pengolahan gambar.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  const side = Math.min(image.width, image.height);
  const sx = (image.width - side) / 2;
  const sy = (image.height - side) / 2;
  ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);
  const output = canvas.toDataURL("image/jpeg", 0.82);
  if (output.length > 350_000) {
    throw new Error("Foto terlalu besar setelah dikompresi. Coba gambar lain.");
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Foto gagal diproses."))),
      "image/jpeg",
      0.82,
    );
  });
  return { dataUrl: output, blob };
}

type FieldModalKey = "full_name" | "email" | "phone" | "birth_date" | "gender" | null;
type AvatarFilter = "all" | "perempuan" | "lakilaki" | "janvera";

type ProfileManagerProps = {
  profile: Profile;
  email: string;
  userId: string;
  joinedAt: string | null;
  isDemo: boolean;
  accountStatus: "active" | "inactive";
  emailVerified: boolean;
  localMode: boolean;
};

export function ProfileManager({
  profile,
  email,
  userId,
  joinedAt,
  isDemo,
  accountStatus,
  emailVerified,
  localMode,
}: ProfileManagerProps) {
  const router = useRouter();
  const { dict, language } = usePreferences();
  const t = dict.profile;
  const fileRef = useRef<HTMLInputElement>(null);

  // Saved profile values (optimistic UI synced with server)
  const [savedProfile, setSavedProfile] = useState(profile);

  // Field edit modal state
  const [activeField, setActiveField] = useState<FieldModalKey>(null);
  const [fieldValue, setFieldValue] = useState("");
  const [fieldSaving, setFieldSaving] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  // Avatar modal state
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarFilter, setAvatarFilter] = useState<AvatarFilter>("all");
  const [draftAvatarId, setDraftAvatarId] = useState(profile.avatar_id || DEFAULT_AVATAR_ID);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [draftFileBlob, setDraftFileBlob] = useState<Blob | null>(null);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarNote, setAvatarNote] = useState<string | null>(null);

  // Page-level toast feedback
  const [toast, setToast] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  function showToast(kind: "success" | "error", text: string) {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }

  const locale = language === "en" ? "en-US" : "id-ID";

  const formattedJoinDate = useMemo(() => {
    if (!joinedAt) return dict.notSet;
    try {
      return new Date(joinedAt).toLocaleDateString(locale, {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      return dict.notSet;
    }
  }, [joinedAt, locale, dict.notSet]);

  const formattedBirthDate = useMemo(() => {
    if (!savedProfile.birth_date) return dict.notSet;
    try {
      const [y, m, d] = savedProfile.birth_date.split("-").map(Number);
      return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(locale, {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      return savedProfile.birth_date;
    }
  }, [savedProfile.birth_date, locale, dict.notSet]);

  const genderLabel = useMemo(() => {
    if (savedProfile.gender === "female") return t.genderFemale;
    if (savedProfile.gender === "male") return t.genderMale;
    if (savedProfile.gender === "other") return t.genderOther;
    return dict.notSet;
  }, [savedProfile.gender, t, dict.notSet]);

  // Featured preview avatars (compact horizontal row: coin + mix perempuan & laki-laki)
  const featuredAvatars = useMemo(() => {
    const pickIds = ["nami", "nico-robin", "boa-hancock", "monkey-d-luffy", "roronoa-zoro", "sanji"];
    const base = pickIds
      .map((id) => AVATARS.find((a) => a.id === id))
      .filter((a): a is (typeof AVATARS)[number] => Boolean(a));
    // Ensure currently selected character avatar is visible in preview row
    const activeChar = AVATARS.find((a) => a.id === savedProfile.avatar_id);
    if (activeChar && !base.some((a) => a.id === activeChar.id) && activeChar.id !== "coin") {
      return [activeChar, ...base.slice(0, 5)];
    }
    return base;
  }, [savedProfile.avatar_id]);

  const filteredAvatars = useMemo(() => {
    if (avatarFilter === "all") return AVATARS;
    return AVATARS.filter((a) => a.group === avatarFilter);
  }, [avatarFilter]);

  function openFieldModal(key: FieldModalKey) {
    setFieldError(null);
    setActiveField(key);
    if (key === "full_name") setFieldValue(savedProfile.full_name || "");
    else if (key === "phone") setFieldValue(savedProfile.phone || "");
    else if (key === "birth_date") setFieldValue(savedProfile.birth_date || "");
    else if (key === "gender") setFieldValue(savedProfile.gender || "");
    else setFieldValue(email);
  }

  async function saveFieldModal() {
    if (!activeField || activeField === "email") return;
    setFieldSaving(true);
    setFieldError(null);

    const payload: Parameters<typeof updateProfile>[0] = {};
    if (activeField === "full_name") payload.full_name = fieldValue;
    if (activeField === "phone") payload.phone = fieldValue || null;
    if (activeField === "birth_date") payload.birth_date = fieldValue || null;
    if (activeField === "gender") {
      payload.gender = (fieldValue as GenderOption) || null;
    }

    const res = await updateProfile(payload);
    setFieldSaving(false);

    if (!res.ok) {
      setFieldError(res.error);
      return;
    }

    setSavedProfile((prev) => ({
      ...prev,
      ...(activeField === "full_name" ? { full_name: fieldValue.trim() } : {}),
      ...(activeField === "phone" ? { phone: fieldValue.trim() || null } : {}),
      ...(activeField === "birth_date" ? { birth_date: fieldValue || null } : {}),
      ...(activeField === "gender" ? { gender: (fieldValue as GenderOption) || null } : {}),
    }));
    setActiveField(null);
    showToast("success", t.savedSuccess);
    router.refresh();
  }

  function openAvatarModal() {
    setDraftAvatarId(savedProfile.avatar_id || DEFAULT_AVATAR_ID);
    setDraftAvatarUrl(savedProfile.avatar_url);
    setDraftFileBlob(null);
    setAvatarError(null);
    setAvatarNote(null);
    setAvatarModalOpen(true);
  }

  async function quickSelectAvatar(id: string) {
    setAvatarSaving(true);
    const res = await updateProfile({ avatar_id: id, avatar_url: null });
    setAvatarSaving(false);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setSavedProfile((prev) => ({ ...prev, avatar_id: id, avatar_url: null }));
    setDraftAvatarId(id);
    setDraftAvatarUrl(null);
    if (localMode) writeLocalAvatar(userId, null, id);
    showToast("success", t.avatarSaved);
    router.refresh();
  }

  async function onFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    setAvatarError(null);
    setAvatarNote(null);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setAvatarError("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setAvatarError("Ukuran foto maksimal 5MB.");
      return;
    }
    try {
      const { dataUrl, blob } = await compressImage(file);
      setDraftAvatarUrl(dataUrl);
      setDraftFileBlob(blob);
      setAvatarNote(t.photoReady);
      if (!avatarModalOpen) {
        setAvatarModalOpen(true);
      }
    } catch (e) {
      setAvatarError(e instanceof Error ? e.message : "Foto gagal diproses.");
    }
  }

  async function saveAvatarChanges() {
    setAvatarSaving(true);
    setAvatarError(null);
    setAvatarNote(null);

    let finalAvatarUrl = draftAvatarUrl;

    if (draftFileBlob && !localMode) {
      const fd = new FormData();
      fd.append("file", new File([draftFileBlob], "avatar.jpg", { type: "image/jpeg" }));
      const uploaded = await uploadAvatarFile(fd);
      if (uploaded.ok) {
        finalAvatarUrl = uploaded.url;
      }
      // Jika Storage belum aktif, tetap gunakan compressed dataUrl dengan aman
    }

    const res = await updateProfile({
      avatar_id: draftAvatarId,
      avatar_url: finalAvatarUrl,
    });
    setAvatarSaving(false);

    if (!res.ok) {
      setAvatarError(res.error);
      return;
    }

    if (localMode) {
      writeLocalAvatar(userId, finalAvatarUrl, draftAvatarId);
    }

    setSavedProfile((prev) => ({
      ...prev,
      avatar_id: draftAvatarId,
      avatar_url: finalAvatarUrl,
    }));
    setDraftFileBlob(null);
    setAvatarModalOpen(false);
    showToast("success", t.avatarSaved);
    router.refresh();
  }

  const infoRows: Array<{
    key: Exclude<FieldModalKey, null>;
    label: string;
    value: string;
    icon: ReactNode;
  }> = [
    {
      key: "full_name",
      label: t.fullName,
      value: savedProfile.full_name || dict.notSet,
      icon: <UserIcon className="h-4.5 w-4.5" />,
    },
    {
      key: "email",
      label: t.email,
      value: email || dict.notSet,
      icon: <MailIcon className="h-4.5 w-4.5" />,
    },
    {
      key: "phone",
      label: t.phone,
      value: savedProfile.phone || dict.notSet,
      icon: <PhoneIcon className="h-4.5 w-4.5" />,
    },
    {
      key: "birth_date",
      label: t.birthDate,
      value: formattedBirthDate,
      icon: <CalendarIcon className="h-4.5 w-4.5" />,
    },
    {
      key: "gender",
      label: t.gender,
      value: genderLabel,
      icon: <GenderIcon className="h-4.5 w-4.5" />,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-8">
      {/* Header Profil */}
      <header className="janvera-card relative overflow-hidden p-5 sm:p-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <Link
              href="/ringkasan"
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#eadfdd] bg-[#fbf7f6] text-[#6f1d2a] transition hover:bg-[#f6e8e6]"
              aria-label={dict.back}
              title={dict.back}
            >
              <ArrowLeftIcon className="h-4.5 w-4.5" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <JanveraLogoMark className="h-6 w-6 shrink-0" />
                <span className="text-xs font-bold tracking-[0.2em] text-[#8f2436]">JANVÉRA</span>
              </div>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#2a1f1f] sm:text-[1.7rem]">
                {t.title}
              </h1>
              <p className="mt-1 text-sm text-[#7a6a6a]">{t.desc}</p>
            </div>
          </div>
          <div className="hidden shrink-0 sm:block">
            <WalletIllustration className="h-24 w-36 md:h-28 md:w-40" />
          </div>
        </div>
      </header>

      {toast && (
        <div
          role="status"
          className={`janvera-fade-in flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-sm ${
            toast.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${
              toast.kind === "success" ? "bg-emerald-600" : "bg-red-600"
            }`}
          >
            <CheckIcon className="h-3 w-3" />
          </span>
          <span>{toast.text}</span>
        </div>
      )}

      {/* Kartu Identitas Pengguna */}
      <section className="janvera-card p-5 sm:p-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <div className="relative shrink-0">
              <div className="rounded-full bg-[linear-gradient(145deg,#fff1ef_0%,#e8c3c6_100%)] p-1 shadow-[0_8px_24px_rgba(111,29,42,0.14)]">
                <AvatarView
                  avatarId={savedProfile.avatar_id}
                  avatarUrl={savedProfile.avatar_url}
                  userId={localMode ? userId : undefined}
                  className="h-20 w-20 rounded-full bg-white ring-2 ring-white sm:h-24 sm:w-24"
                  emojiClassName="text-4xl"
                />
              </div>
              <button
                type="button"
                onClick={openAvatarModal}
                aria-label={t.changeAvatar}
                title={t.changeAvatar}
                className="janvera-accent-bg absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow-md transition hover:scale-105"
              >
                <CameraIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="break-words text-lg font-bold text-[#2a1f1f] sm:text-xl">
                  {savedProfile.full_name || "Pengguna JANVÉRA"}
                </h2>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    isDemo
                      ? "bg-[#f8ecea] text-[#8f2436]"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {isDemo ? dict.accountDemo : dict.accountRegular}
                </span>
              </div>
              <p className="mt-1 truncate text-sm text-[#7a6a6a]">{email}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#9a8a8a]">
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>
                  {dict.joinedAt} {formattedJoinDate}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openFieldModal("full_name")}
            aria-label={dict.edit}
            title={`${dict.edit} ${t.fullName}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center self-end rounded-full border border-[#eadfdd] bg-[#fbf7f6] text-[#6f1d2a] transition hover:bg-[#f6e8e6] sm:self-center"
          >
            <PencilIcon className="h-4 w-4" />
          </button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Informasi Pribadi */}
        <section className="janvera-card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#2a1f1f]">{t.personalInfo}</h2>
          </div>

          <div className="divide-y divide-[#f1e7e5]">
            {infoRows.map((row) => (
              <button
                key={row.key}
                type="button"
                onClick={() => openFieldModal(row.key)}
                className="group flex w-full items-center gap-3.5 py-3.5 text-left transition hover:opacity-90"
              >
                <span className="janvera-accent-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105">
                  {row.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#8a7a7a]">{row.label}</p>
                  <p
                    className={`mt-0.5 truncate text-sm font-medium ${
                      row.value === dict.notSet ? "italic text-[#9a8a8a]" : "text-[#2a1f1f]"
                    }`}
                  >
                    {row.value}
                  </p>
                </div>
                <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#b4a1a1] transition group-hover:translate-x-0.5 group-hover:text-[#6f1d2a]" />
              </button>
            ))}
          </div>
        </section>

        {/* Kolom kanan: Avatar + Tentang Akun */}
        <div className="space-y-6">
          {/* Avatar Karakter */}
          <section className="janvera-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#2a1f1f]">{t.avatarTitle}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#7a6a6a]">{t.avatarDesc}</p>
              </div>
              <button
                type="button"
                onClick={openAvatarModal}
                className="janvera-btn-secondary shrink-0 !px-3.5 !py-1.5 !text-xs"
              >
                {t.changeAvatar}
              </button>
            </div>

            {/* Preview row karakter One Piece */}
            <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-3">
              {featuredAvatars.map((avatar) => {
                const selected = savedProfile.avatar_id === avatar.id && !savedProfile.avatar_url;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    disabled={avatarSaving}
                    onClick={() => quickSelectAvatar(avatar.id)}
                    aria-pressed={selected}
                    title={avatar.name}
                    className={`group relative flex flex-col items-center rounded-2xl border p-2.5 transition ${
                      selected
                        ? "border-[#8f2436] bg-[#fff5f5] ring-2 ring-[#8f2436]/20"
                        : "border-[#eadfdd] bg-white hover:-translate-y-0.5 hover:border-[#d8b0aa]"
                    }`}
                  >
                    {selected && (
                      <span className="janvera-accent-bg absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full shadow-sm">
                        <CheckIcon className="h-3 w-3" />
                      </span>
                    )}
                    <div
                      className="flex h-14 w-14 items-center justify-center rounded-full p-0.5 ring-1 ring-black/5"
                      style={{
                        background: `linear-gradient(145deg, #fff1ef 0%, ${avatar.bg} 100%)`,
                      }}
                    >
                      <AvatarView
                        avatarId={avatar.id}
                        avatarUrl={null}
                        className="h-full w-full rounded-full"
                      />
                    </div>
                    <span className="mt-2 w-full truncate text-center text-[11px] font-medium text-[#4a3a3a]">
                      {avatar.name.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={openAvatarModal}
                className="janvera-btn-primary !px-4 !py-2 !text-xs"
              >
                {t.more} ({AVATARS.length})
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="janvera-btn-secondary !px-3.5 !py-2 !text-xs"
              >
                {t.uploadOwn}
              </button>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFileSelected}
              className="hidden"
            />
          </section>

          {/* Tentang Akun */}
          <section className="janvera-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="janvera-accent-badge flex h-9 w-9 items-center justify-center rounded-xl">
                <InfoIcon className="h-4.5 w-4.5" />
              </span>
              <h2 className="text-base font-semibold text-[#2a1f1f]">{t.aboutAccount}</h2>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-[#fbf7f6] px-3.5 py-2.5">
                <span className="text-[#7a6a6a]">{t.accountType}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isDemo
                      ? "bg-[#f8ecea] text-[#8f2436]"
                      : "bg-[#f3eaea] text-[#6f1d2a]"
                  }`}
                >
                  {isDemo ? dict.accountDemo : dict.accountRegular}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#fbf7f6] px-3.5 py-2.5">
                <span className="text-[#7a6a6a]">{t.accountStatus}</span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    accountStatus === "active"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      accountStatus === "active" ? "bg-emerald-600" : "bg-red-600"
                    }`}
                  />
                  {accountStatus === "active" ? dict.statusActive : dict.statusInactive}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#fbf7f6] px-3.5 py-2.5">
                <span className="text-[#7a6a6a]">{t.email}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    emailVerified
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {emailVerified ? dict.emailVerified : dict.emailUnverified}
                </span>
              </div>
            </div>

            <Link
              href="/pengaturan"
              className="mt-4 flex items-center justify-between rounded-xl border border-[#eadfdd] px-3.5 py-2.5 text-sm font-medium text-[#6f1d2a] transition hover:bg-[#fbf4f3]"
            >
              <span className="flex items-center gap-2">
                <SettingsIcon className="h-4 w-4" />
                {dict.settings}
              </span>
              <ChevronRightIcon className="h-4 w-4" />
            </Link>
          </section>
        </div>
      </div>

      {/* Modal Edit Informasi Pribadi */}
      <Modal
        open={activeField !== null}
        onClose={() => setActiveField(null)}
        title={
          activeField === "full_name"
            ? `${t.editTitle} ${t.fullName}`
            : activeField === "phone"
              ? `${t.editTitle} ${t.phone}`
              : activeField === "birth_date"
                ? `${t.editTitle} ${t.birthDate}`
                : activeField === "gender"
                  ? `${t.editTitle} ${t.gender}`
                  : t.email
        }
        maxWidth="max-w-md"
      >
        {activeField === "email" ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#fbf7f6] p-3.5 text-sm text-[#4a3a3a]">
              <p className="text-xs text-[#8a7a7a]">{t.email}</p>
              <p className="mt-0.5 font-semibold">{email}</p>
            </div>
            <p className="text-sm leading-relaxed text-[#7a6a6a]">{t.manageEmailHint}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveField(null)}
                className="janvera-btn-secondary"
              >
                {dict.close}
              </button>
              <Link href="/pengaturan?tab=email" className="janvera-btn-primary">
                {t.goToSettings}
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveFieldModal();
            }}
            className="space-y-4"
          >
            {activeField === "full_name" && (
              <div>
                <label className="janvera-label" htmlFor="edit-full-name">
                  {t.fullName}
                </label>
                <input
                  id="edit-full-name"
                  type="text"
                  required
                  maxLength={80}
                  value={fieldValue}
                  onChange={(e) => setFieldValue(e.target.value)}
                  className="janvera-input"
                  placeholder={t.fullName}
                />
              </div>
            )}

            {activeField === "phone" && (
              <div>
                <label className="janvera-label" htmlFor="edit-phone">
                  {t.phone}
                </label>
                <input
                  id="edit-phone"
                  type="tel"
                  maxLength={25}
                  value={fieldValue}
                  onChange={(e) => setFieldValue(e.target.value)}
                  className="janvera-input"
                  placeholder="08xxxxxxxxxx"
                />
              </div>
            )}

            {activeField === "birth_date" && (
              <div>
                <label className="janvera-label" htmlFor="edit-birth-date">
                  {t.birthDate}
                </label>
                <input
                  id="edit-birth-date"
                  type="date"
                  value={fieldValue}
                  onChange={(e) => setFieldValue(e.target.value)}
                  className="janvera-input"
                />
              </div>
            )}

            {activeField === "gender" && (
              <div>
                <label className="janvera-label" htmlFor="edit-gender">
                  {t.gender}
                </label>
                <select
                  id="edit-gender"
                  value={fieldValue}
                  onChange={(e) => setFieldValue(e.target.value)}
                  className="janvera-input"
                >
                  <option value="">{dict.notSet}</option>
                  <option value="female">{t.genderFemale}</option>
                  <option value="male">{t.genderMale}</option>
                  <option value="other">{t.genderOther}</option>
                </select>
              </div>
            )}

            {fieldError && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{fieldError}</p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveField(null)}
                disabled={fieldSaving}
                className="janvera-btn-secondary"
              >
                {dict.cancel}
              </button>
              <button type="submit" disabled={fieldSaving} className="janvera-btn-primary">
                {fieldSaving ? dict.saving : dict.saveChanges}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Koleksi Avatar Lengkap & Upload Foto */}
      <Modal
        open={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        title={t.avatarTitle}
        subtitle={t.avatarDesc}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-5">
          {/* Preview Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eadfdd] bg-[#fbf7f6] p-4">
            <div className="flex items-center gap-4">
              <div className="rounded-full bg-[linear-gradient(145deg,#fff1ef_0%,#e8c3c6_100%)] p-1 shadow-sm">
                <AvatarView
                  avatarId={draftAvatarId}
                  avatarUrl={draftAvatarUrl}
                  className="h-16 w-16 rounded-full bg-white ring-2 ring-white sm:h-20 sm:w-20"
                  emojiClassName="text-3xl"
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#2a1f1f]">{t.previewLabel}</p>
                <p className="mt-0.5 text-xs text-[#7a6a6a]">
                  {draftAvatarUrl
                    ? t.uploadOwn
                    : AVATARS.find((a) => a.id === draftAvatarId)?.name ?? "Koin JANVÉRA"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftAvatarId(DEFAULT_AVATAR_ID);
                setDraftAvatarUrl(null);
                setDraftFileBlob(null);
                setAvatarError(null);
                setAvatarNote(null);
              }}
              className="janvera-btn-secondary !px-3 !py-1.5 !text-xs"
            >
              {t.resetDefault}
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: t.filterAll },
                { id: "perempuan", label: t.filterFemale },
                { id: "lakilaki", label: t.filterMale },
                { id: "janvera", label: t.filterBrand },
              ] as const
            ).map((tab) => {
              const active = avatarFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAvatarFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "janvera-accent-bg shadow-sm"
                      : "border border-[#eadfdd] bg-white text-[#6a5a5a] hover:bg-[#fbf4f3]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Grid Koleksi Avatar */}
          <div className="grid max-h-[320px] grid-cols-3 gap-3 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-5">
            {filteredAvatars.map((avatar) => {
              const selected = draftAvatarId === avatar.id && !draftAvatarUrl;
              return (
                <button
                  key={avatar.id}
                  type="button"
                  onClick={() => {
                    setDraftAvatarId(avatar.id);
                    setDraftAvatarUrl(null);
                    setDraftFileBlob(null);
                    setAvatarError(null);
                    setAvatarNote(null);
                  }}
                  aria-pressed={selected}
                  className={`group relative flex flex-col items-center rounded-2xl border p-2.5 transition ${
                    selected
                      ? "border-[#8f2436] bg-[#fff6f6] shadow-md ring-2 ring-[#8f2436]/20"
                      : "border-[#eadfdd] bg-white hover:-translate-y-0.5 hover:border-[#d8b0aa]"
                  }`}
                >
                  {selected && (
                    <span className="janvera-accent-bg absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full shadow-sm">
                      <CheckIcon className="h-3 w-3" />
                    </span>
                  )}
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-full p-0.5 ring-1 ring-black/5 transition group-hover:scale-105"
                    style={{
                      background: `linear-gradient(145deg, #fff1ef 0%, ${avatar.bg} 100%)`,
                    }}
                  >
                    <AvatarView
                      avatarId={avatar.id}
                      avatarUrl={null}
                      className="h-full w-full rounded-full"
                    />
                  </div>
                  <span className="mt-2 w-full truncate text-center text-[11px] font-semibold text-[#2a1f1f]">
                    {avatar.name}
                  </span>
                  {avatar.label && (
                    <span className="mt-0.5 truncate text-[10px] text-[#9a8a8a]">{avatar.label}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Upload foto sendiri */}
          <div className="rounded-2xl border border-dashed border-[#dccfcc] bg-[#fdfaf9] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#2a1f1f]">{t.uploadOwn}</p>
                <p className="mt-0.5 text-xs text-[#8a7a7a]">{t.uploadHint}</p>
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="janvera-btn-secondary !px-3.5 !py-2 !text-xs"
              >
                <span className="flex items-center gap-1.5">
                  <CameraIcon className="h-3.5 w-3.5" />
                  {t.uploadOwn}
                </span>
              </button>
            </div>
            {draftAvatarUrl && (
              <button
                type="button"
                onClick={() => {
                  setDraftAvatarUrl(null);
                  setDraftFileBlob(null);
                }}
                className="mt-2 text-xs font-medium text-[#8f2436] underline"
              >
                {t.removePhoto}
              </button>
            )}
          </div>

          {avatarError && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{avatarError}</p>
          )}
          {avatarNote && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{avatarNote}</p>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#f1e7e5] pt-4">
            <button
              type="button"
              onClick={() => setAvatarModalOpen(false)}
              disabled={avatarSaving}
              className="janvera-btn-secondary"
            >
              {dict.cancel}
            </button>
            <button
              type="button"
              onClick={() => void saveAvatarChanges()}
              disabled={avatarSaving}
              className="janvera-btn-primary"
            >
              {avatarSaving ? dict.saving : dict.saveChanges}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
