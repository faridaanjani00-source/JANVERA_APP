"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  changeEmail,
  changePassword,
  requestAccountDeletion,
  signOutOtherSessions,
  updatePreferences,
} from "@/lib/actions/profile";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";
import { usePreferences } from "@/components/PreferencesProvider";
import { Modal } from "@/components/ui/Modal";
import { ACCENT_OPTIONS } from "@/lib/i18n";
import {
  ArrowLeftIcon,
  BellIcon,
  CheckIcon,
  ChevronRightIcon,
  DownloadIcon,
  GlobeIcon,
  LockIcon,
  LogOutIcon,
  MailIcon,
  MonitorIcon,
  MoonIcon,
  PieIcon,
  ReceiptIcon,
  RepeatIcon,
  SettingsIllustration,
  ShieldIcon,
  SunIcon,
  TrashIcon,
} from "@/components/ui/JanveraIcons";
import { clearOwnTransactions } from "@/lib/actions/transactions";
import type {
  AccentPreference,
  LanguagePreference,
  Profile,
  ThemePreference,
} from "@/lib/janvera";

type SettingsModalKey = "password" | "email" | "security" | "delete" | null;

type SettingsManagerProps = {
  profile: Profile;
  email: string;
  lastSignInAt: string | null;
  emailVerified: boolean;
  appVersion: string;
  initialModal?: SettingsModalKey;
};

function ToggleSwitch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6.5 w-11.5 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--janvera-accent-ring)] disabled:opacity-60 ${
        checked ? "bg-[var(--janvera-primary)]" : "bg-[#d8cbca]"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "translate-x-[22px]" : "translate-x-[3px]"
        }`}
      />
    </button>
  );
}

export function SettingsManager({
  profile,
  email,
  lastSignInAt,
  emailVerified,
  appVersion,
  initialModal = null,
}: SettingsManagerProps) {
  const router = useRouter();
  const {
    theme,
    accent,
    language,
    setTheme,
    setAccent,
    setLanguage,
    dict,
  } = usePreferences();
  const t = dict.settingsPage;

  const [modal, setModal] = useState<SettingsModalKey>(initialModal);

  // Notification toggles
  const [notif, setNotif] = useState({
    notif_app: profile.notif_app,
    notif_bills: profile.notif_bills,
    notif_budget: profile.notif_budget,
    notif_recurring: profile.notif_recurring,
  });
  const [savingNotifKey, setSavingNotifKey] = useState<string | null>(null);
  const [deletionRequestedAt, setDeletionRequestedAt] = useState<string | null>(
    profile.deletion_requested_at,
  );

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  // Email form state
  const [newEmail, setNewEmail] = useState("");
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);

  // Security state
  const [sessionBusy, setSessionBusy] = useState(false);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);
  const [sessionErr, setSessionErr] = useState<string | null>(null);

  // Delete account state
  const [deleteText, setDeleteText] = useState("");
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [clearingTransactions, setClearingTransactions] = useState(false);

  function showToast(kind: "success" | "error", text: string) {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }

  const locale = language === "en" ? "en-US" : "id-ID";
  const formattedLastLogin = useMemo(() => {
    if (!lastSignInAt) return dict.notSet;
    try {
      return new Date(lastSignInAt).toLocaleString(locale, {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dict.notSet;
    }
  }, [lastSignInAt, locale, dict.notSet]);

  async function handleThemeChange(next: ThemePreference) {
    setTheme(next);
    const res = await updatePreferences({ theme: next });
    if (!res.ok) showToast("error", res.error);
    else showToast("success", t.saved);
  }

  async function handleAccentChange(next: AccentPreference) {
    setAccent(next);
    const res = await updatePreferences({ accent: next });
    if (!res.ok) showToast("error", res.error);
    else showToast("success", t.saved);
  }

  async function handleLanguageChange(next: LanguagePreference) {
    setLanguage(next);
    const res = await updatePreferences({ language: next });
    if (!res.ok) {
      showToast("error", res.error);
    } else {
      showToast(
        "success",
        next === "en" ? "Language updated successfully." : "Bahasa berhasil diperbarui.",
      );
      router.refresh();
    }
  }

  async function handleToggleNotif(key: keyof typeof notif, value: boolean) {
    setSavingNotifKey(key);
    setNotif((prev) => ({ ...prev, [key]: value }));
    const res = await updatePreferences({ [key]: value });
    setSavingNotifKey(null);
    if (!res.ok) {
      setNotif((prev) => ({ ...prev, [key]: !value }));
      showToast("error", res.error);
    } else {
      showToast("success", t.saved);
      router.refresh();
    }
  }

  async function submitPassword() {
    setPwError(null);
    setPwSuccess(null);
    setPwSaving(true);
    const res = await changePassword({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    setPwSaving(false);
    if (!res.ok) {
      setPwError(res.error);
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwSuccess(
      language === "en"
        ? "Password updated successfully."
        : "Kata sandi berhasil diperbarui.",
    );
  }

  async function submitEmail() {
    setEmailError(null);
    setEmailSuccess(null);
    setEmailSaving(true);
    const res = await changeEmail({ newEmail });
    setEmailSaving(false);
    if (!res.ok) {
      setEmailError(res.error);
      return;
    }
    setNewEmail("");
    setEmailSuccess(
      language === "en"
        ? "Verification link sent. Please check your new email inbox to confirm."
        : "Tautan verifikasi telah dikirim. Silakan cek kotak masuk email baru Anda untuk mengonfirmasi.",
    );
  }

  async function handleSignOutOthers() {
    setSessionBusy(true);
    setSessionErr(null);
    setSessionMsg(null);
    const res = await signOutOtherSessions();
    setSessionBusy(false);
    if (!res.ok) {
      setSessionErr(res.error);
      return;
    }
    setSessionMsg(
      language === "en"
        ? "Other active sessions have been signed out."
        : "Semua sesi di perangkat lain berhasil dikeluarkan.",
    );
  }

  async function submitDeleteRequest() {
    setDeleteError(null);
    setDeleteSaving(true);
    const res = await requestAccountDeletion({ confirmationText: deleteText });
    setDeleteSaving(false);
    if (!res.ok) {
      setDeleteError(res.error);
      return;
    }
    setDeletionRequestedAt(new Date().toISOString());
    setDeleteText("");
    setModal(null);
    showToast(
      "success",
      language === "en"
        ? "Account deletion request submitted safely."
        : "Permintaan penghapusan akun telah dicatat dengan aman.",
    );
    router.refresh();
  }

  async function handleClearTransactions() {
    const message =
      language === "en"
        ? "Delete all transactions and transfers on this account? Accounts, categories, budgets, goals, and bills will remain."
        : "Hapus semua transaksi dan transfer pada akun ini? Sumber dana, kategori, anggaran, target, dan tagihan tetap dipertahankan.";
    if (!window.confirm(message)) return;
    setClearingTransactions(true);
    const res = await clearOwnTransactions();
    setClearingTransactions(false);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    showToast(
      "success",
      language === "en"
        ? "Your transactions and transfers have been cleared."
        : "Transaksi dan transfer akun Anda berhasil dikosongkan.",
    );
    router.refresh();
  }

  function downloadFile(format: "csv" | "json" | "profile") {
    const link = document.createElement("a");
    link.href = `/api/export?format=${format}`;
    link.download = "";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const notifItems: Array<{
    key: keyof typeof notif;
    title: string;
    desc: string;
    icon: typeof BellIcon;
  }> = [
    { key: "notif_app", title: t.notifApp, desc: t.notifAppDesc, icon: BellIcon },
    { key: "notif_bills", title: t.notifBills, desc: t.notifBillsDesc, icon: ReceiptIcon },
    { key: "notif_budget", title: t.notifBudget, desc: t.notifBudgetDesc, icon: PieIcon },
    { key: "notif_recurring", title: t.notifRecurring, desc: t.notifRecurringDesc, icon: RepeatIcon },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-8">
      {/* Header Pengaturan */}
      <header className="janvera-card relative overflow-hidden p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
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
            <SettingsIllustration className="h-24 w-36 md:h-28 md:w-40" />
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

      {/* Pengaturan Akun */}
      <section className="janvera-card p-5 sm:p-6">
        <h2 className="mb-3 text-base font-semibold text-[#2a1f1f]">{t.accountSection}</h2>
        <div className="divide-y divide-[#f1e7e5]">
          <button
            type="button"
            onClick={() => {
              setPwError(null);
              setPwSuccess(null);
              setModal("password");
            }}
            className="group flex w-full items-center gap-3.5 py-3.5 text-left transition hover:opacity-90"
          >
            <span className="janvera-accent-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <LockIcon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#2a1f1f]">{t.changePassword}</p>
              <p className="text-xs text-[#7a6a6a]">{t.changePasswordDesc}</p>
            </div>
            <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#b4a1a1] transition group-hover:translate-x-0.5 group-hover:text-[#6f1d2a]" />
          </button>

          <button
            id="email"
            type="button"
            onClick={() => {
              setEmailError(null);
              setEmailSuccess(null);
              setModal("email");
            }}
            className="group flex w-full items-center gap-3.5 py-3.5 text-left transition hover:opacity-90"
          >
            <span className="janvera-accent-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <MailIcon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#2a1f1f]">{t.manageEmail}</p>
              <p className="truncate text-xs text-[#7a6a6a]">{email || t.manageEmailDesc}</p>
            </div>
            <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#b4a1a1] transition group-hover:translate-x-0.5 group-hover:text-[#6f1d2a]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSessionErr(null);
              setSessionMsg(null);
              setModal("security");
            }}
            className="group flex w-full items-center gap-3.5 py-3.5 text-left transition hover:opacity-90"
          >
            <span className="janvera-accent-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <ShieldIcon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#2a1f1f]">{t.security}</p>
              <p className="text-xs text-[#7a6a6a]">{t.securityDesc}</p>
            </div>
            <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#b4a1a1] transition group-hover:translate-x-0.5 group-hover:text-[#6f1d2a]" />
          </button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Preferensi Aplikasi */}
        <section className="janvera-card space-y-6 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-[#2a1f1f]">{t.preferencesSection}</h2>

          {/* Tema Tampilan */}
          <div>
            <p className="text-sm font-medium text-[#2a1f1f]">{t.themeTitle}</p>
            <p className="mt-0.5 text-xs text-[#7a6a6a]">{t.themeDesc}</p>
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: "light", label: t.themeLight, icon: SunIcon },
                  { id: "dark", label: t.themeDark, icon: MoonIcon },
                  { id: "system", label: t.themeSystem, icon: MonitorIcon },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleThemeChange(item.id)}
                    aria-pressed={active}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border px-3 py-3 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--janvera-accent)] bg-[var(--janvera-accent-soft)] text-[var(--janvera-accent-text)] ring-2 ring-[var(--janvera-accent-ring)]"
                        : "border-[#eadfdd] bg-white text-[#6a5a5a] hover:border-[#d8b0aa]"
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Warna Aksen */}
          <div>
            <p className="text-sm font-medium text-[#2a1f1f]">{t.accentTitle}</p>
            <p className="mt-0.5 text-xs text-[#7a6a6a]">{t.accentDesc}</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {ACCENT_OPTIONS.map((opt) => {
                const active = accent === opt.id;
                const isLightSwatch =
                  opt.id === "soft-pink" || opt.id === "soft-peach" || opt.id === "cream";
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void handleAccentChange(opt.id)}
                    aria-pressed={active}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? "border-[var(--janvera-accent)] bg-[var(--janvera-accent-soft)] text-[var(--janvera-accent-text)] ring-2 ring-[var(--janvera-accent-ring)]"
                        : "border-[#eadfdd] bg-white text-[#4a3a3a] hover:border-[#d8b0aa]"
                    }`}
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: opt.swatch }}
                    >
                      {active && (
                        <CheckIcon
                          className={`h-3.5 w-3.5 ${isLightSwatch ? "text-[#4a2b25]" : "text-white"}`}
                        />
                      )}
                    </span>
                    <span className="truncate">{language === "en" ? opt.labelEn : opt.labelId}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bahasa */}
          <div>
            <div className="flex items-center gap-2">
              <GlobeIcon className="h-4 w-4 text-[var(--janvera-accent-text)]" />
              <p className="text-sm font-medium text-[#2a1f1f]">{t.languageTitle}</p>
            </div>
            <p className="mt-0.5 text-xs text-[#7a6a6a]">{t.languageDesc}</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: "id", label: t.langId, badge: "ID" },
                  { id: "en", label: t.langEn, badge: "EN" },
                ] as const
              ).map((lang) => {
                const active = language === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => void handleLanguageChange(lang.id)}
                    aria-pressed={active}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--janvera-accent)] bg-[var(--janvera-accent-soft)] text-[var(--janvera-accent-text)] ring-2 ring-[var(--janvera-accent-ring)]"
                        : "border-[#eadfdd] bg-white text-[#6a5a5a] hover:border-[#d8b0aa]"
                    }`}
                  >
                    <span className="truncate">{lang.label}</span>
                    <span className="rounded-md bg-black/5 px-1.5 py-0.5 text-[10px] font-bold">
                      {lang.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Notifikasi & Pengingat */}
        <section className="janvera-card flex flex-col p-5 sm:p-6">
          <h2 className="mb-3 text-base font-semibold text-[#2a1f1f]">{t.notifSection}</h2>
          <div className="divide-y divide-[#f1e7e5]">
            {notifItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.key} className="flex items-center justify-between gap-3 py-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="janvera-accent-badge flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2a1f1f]">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#7a6a6a]">{item.desc}</p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={notif[item.key]}
                    disabled={savingNotifKey === item.key}
                    onChange={(next) => void handleToggleNotif(item.key, next)}
                    label={item.title}
                  />
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Data & Lainnya */}
      <section className="janvera-card p-5 sm:p-6">
        <h2 className="mb-3 text-base font-semibold text-[#2a1f1f]">{t.dataSection}</h2>
        <div className="divide-y divide-[#f1e7e5]">
          <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="janvera-accent-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <DownloadIcon className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#2a1f1f]">{t.exportData}</p>
                <p className="text-xs text-[#7a6a6a]">{t.exportDataDesc}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadFile("csv")}
                className="janvera-btn-secondary !px-3.5 !py-2 !text-xs"
              >
                {t.exportCsv}
              </button>
              <button
                type="button"
                onClick={() => downloadFile("json")}
                className="janvera-btn-primary !px-3.5 !py-2 !text-xs"
              >
                {t.exportJson}
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="janvera-accent-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <ReceiptIcon className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#2a1f1f]">{t.downloadUserData}</p>
                <p className="text-xs text-[#7a6a6a]">{t.downloadUserDataDesc}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => downloadFile("profile")}
              className="janvera-btn-secondary shrink-0 self-start !px-3.5 !py-2 !text-xs sm:self-center"
            >
              {t.downloadProfileBtn}
            </button>
          </div>

          <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <TrashIcon className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-red-700">{t.deleteAccount}</p>
                <p className="text-xs text-[#7a6a6a]">{t.deleteAccountDesc}</p>
                {deletionRequestedAt && (
                  <p className="mt-1 text-xs font-medium text-amber-700">
                    {language === "en"
                      ? `Deletion request recorded on ${new Date(deletionRequestedAt).toLocaleDateString(locale)}.`
                      : `Permintaan penghapusan telah dicatat pada ${new Date(deletionRequestedAt).toLocaleDateString(locale)}.`}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeleteText("");
                setModal("delete");
              }}
              className="shrink-0 self-start rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 sm:self-center"
            >
              {t.deleteAccountBtn}
            </button>
          </div>

          <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <TrashIcon className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-amber-800">{t.clearTransactions}</p>
                <p className="text-xs text-[#7a6a6a]">{t.clearTransactionsDesc}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleClearTransactions()}
              disabled={clearingTransactions}
              className="shrink-0 self-start rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60 sm:self-center"
            >
              {clearingTransactions ? (language === "en" ? "Clearing..." : "Mengosongkan...") : t.clearTransactionsBtn}
            </button>
          </div>

          <div className="flex items-center justify-between pt-4 text-sm">
            <span className="text-[#7a6a6a]">{t.appVersion}</span>
            <span className="rounded-full bg-[#fbf7f6] px-3 py-1 text-xs font-semibold text-[#6f1d2a]">
              JANVÉRA v{appVersion}
            </span>
          </div>
        </div>
      </section>

      {/* Modal Ubah Kata Sandi */}
      <Modal
        open={modal === "password"}
        onClose={() => setModal(null)}
        title={t.changePassword}
        subtitle={t.changePasswordDesc}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPassword();
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="pw-current" className="janvera-label">
              {t.currentPassword}
            </label>
            <div className="relative">
              <input
                id="pw-current"
                type={showCurrent ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="janvera-input !pr-20"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="janvera-accent-text absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold"
              >
                {showCurrent ? t.hidePassword : t.showPassword}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="pw-new" className="janvera-label">
              {t.newPassword}
            </label>
            <div className="relative">
              <input
                id="pw-new"
                type={showNew ? "text" : "password"}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="janvera-input !pr-20"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="janvera-accent-text absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold"
              >
                {showNew ? t.hidePassword : t.showPassword}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="pw-confirm" className="janvera-label">
              {t.confirmPassword}
            </label>
            <div className="relative">
              <input
                id="pw-confirm"
                type={showConfirm ? "text" : "password"}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="janvera-input !pr-20"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="janvera-accent-text absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold"
              >
                {showConfirm ? t.hidePassword : t.showPassword}
              </button>
            </div>
          </div>

          {pwError && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{pwError}</p>}
          {pwSuccess && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{pwSuccess}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setModal(null)} className="janvera-btn-secondary">
              {dict.cancel}
            </button>
            <button type="submit" disabled={pwSaving} className="janvera-btn-primary">
              {pwSaving ? dict.saving : dict.saveChanges}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Kelola Email */}
      <Modal
        open={modal === "email"}
        onClose={() => setModal(null)}
        title={t.manageEmail}
        subtitle={t.manageEmailDesc}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitEmail();
          }}
          className="space-y-4"
        >
          <div className="rounded-xl bg-[#fbf7f6] p-3.5 text-sm">
            <p className="text-xs text-[#8a7a7a]">{t.activeEmail}</p>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[#2a1f1f]">{email}</p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  emailVerified
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {emailVerified ? dict.emailVerified : dict.emailUnverified}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="email-new" className="janvera-label">
              {t.newEmail}
            </label>
            <input
              id="email-new"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="janvera-input"
              placeholder="nama@email.com"
            />
            <p className="mt-1.5 text-xs leading-relaxed text-[#7a6a6a]">{t.emailVerifyNote}</p>
          </div>

          {emailError && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{emailError}</p>
          )}
          {emailSuccess && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {emailSuccess}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setModal(null)} className="janvera-btn-secondary">
              {dict.cancel}
            </button>
            <button type="submit" disabled={emailSaving} className="janvera-btn-primary">
              {emailSaving ? dict.saving : t.sendVerify}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Keamanan Akun */}
      <Modal
        open={modal === "security"}
        onClose={() => setModal(null)}
        title={t.security}
        subtitle={t.securityDesc}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="space-y-2.5 rounded-2xl bg-[#fbf7f6] p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#7a6a6a]">{t.currentSession}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                {t.activeOnDevice}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7a6a6a]">{t.lastLogin}</span>
              <span className="text-xs font-medium text-[#2a1f1f]">{formattedLastLogin}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#eadfdd] p-4">
            <p className="text-sm font-semibold text-[#2a1f1f]">{t.signOutOthers}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#7a6a6a]">{t.signOutOthersDesc}</p>
            <button
              type="button"
              disabled={sessionBusy}
              onClick={() => void handleSignOutOthers()}
              className="janvera-btn-secondary mt-3 inline-flex items-center gap-2 !px-3.5 !py-2 !text-xs"
            >
              <LogOutIcon className="h-3.5 w-3.5" />
              {sessionBusy ? dict.saving : t.signOutOthers}
            </button>
          </div>

          {sessionErr && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{sessionErr}</p>
          )}
          {sessionMsg && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {sessionMsg}
            </p>
          )}

          <div className="flex justify-end">
            <button type="button" onClick={() => setModal(null)} className="janvera-btn-primary">
              {dict.close}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi Penghapusan Akun */}
      <Modal
        open={modal === "delete"}
        onClose={() => setModal(null)}
        title={t.deleteModalTitle}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitDeleteRequest();
          }}
          className="space-y-4"
        >
          <p className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm leading-relaxed text-red-800">
            {t.deleteModalWarning}
          </p>
          <div>
            <label htmlFor="delete-confirm" className="janvera-label">
              {t.deleteConfirmLabel}
            </label>
            <input
              id="delete-confirm"
              type="text"
              required
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              className="janvera-input"
              placeholder={t.deleteConfirmWord}
            />
          </div>
          {deleteError && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{deleteError}</p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setModal(null)} className="janvera-btn-secondary">
              {dict.cancel}
            </button>
            <button
              type="submit"
              disabled={deleteSaving}
              className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {deleteSaving ? dict.saving : t.confirmDelete}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
