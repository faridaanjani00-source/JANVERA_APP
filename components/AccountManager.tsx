"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createAccount,
  setAccountActive,
  updateAccount,
} from "@/lib/actions/accounts";
import { MoneyInput } from "@/components/MoneyInput";
import { formatRupiah } from "@/lib/format";
import type {
  AccountAllocation,
  AccountBalance,
  AccountType,
} from "@/lib/queries";

const ALLOCATION_LABELS: Record<AccountAllocation, string> = {
  general: "Umum",
  emergency: "Dana Darurat",
  savings: "Tabungan",
  investment: "Investasi",
};

interface AccountManagerProps {
  accounts: AccountBalance[];
  onboarding?: boolean;
}

interface AccountFormState {
  id?: string;
  name: string;
  type: AccountType;
  bank_name: string;
  account_number: string;
  allocation: AccountAllocation;
  initial_balance: string;
  is_active: boolean;
}

const EMPTY_FORM: AccountFormState = {
  name: "",
  type: "wallet",
  bank_name: "",
  account_number: "",
  allocation: "general",
  initial_balance: "",
  is_active: true,
};

function AccountForm({
  editing,
  onClose,
}: {
  editing: AccountFormState | null;
  onClose: () => void;
}) {
  const isEdit = Boolean(editing?.id);
  const router = useRouter();
  const [values, setValues] = useState<AccountFormState>(
    editing ?? EMPTY_FORM,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof AccountFormState>(
    key: K,
    value: AccountFormState[K],
  ) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const parsed = {
      name: values.name,
      type: values.type,
      bank_name: values.bank_name || null,
      account_number: values.account_number || null,
      allocation: values.allocation,
      initial_balance: Number(values.initial_balance || 0),
    };
    const result =
      isEdit && values.id
        ? await updateAccount(values.id, parsed)
        : await createAccount(parsed);
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-[#eadfdd] bg-white p-4 shadow-sm"
    >
      <h2 className="text-lg font-semibold text-[#2a1f1f]">
        {isEdit ? "Edit Sumber Dana" : "Tambah Sumber Dana"}
      </h2>

      <div>
        <label
          htmlFor="acc-name"
          className="mb-1 block text-sm font-medium text-[#4a3a3a]"
        >
          Nama
        </label>
        <input
          id="acc-name"
          type="text"
          required
          maxLength={60}
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          className="w-full rounded-xl border border-[#dccfcc] bg-white px-3 py-2 text-sm text-[#2a1f1f] outline-none focus:border-[#8f2436]"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="acc-type"
            className="mb-1 block text-sm font-medium text-[#4a3a3a]"
          >
            Tipe
          </label>
          <select
            id="acc-type"
            value={values.type}
            onChange={(e) => set("type", e.target.value as AccountType)}
            className="w-full rounded-xl border border-[#dccfcc] bg-white px-3 py-2 text-sm text-[#2a1f1f] outline-none focus:border-[#8f2436]"
          >
            <option value="wallet">Dompet</option>
            <option value="bank">Rekening Bank</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="acc-allocation"
            className="mb-1 block text-sm font-medium text-[#4a3a3a]"
          >
            Peruntukan
          </label>
          <select
            id="acc-allocation"
            value={values.allocation}
            onChange={(e) =>
              set("allocation", e.target.value as AccountAllocation)
            }
            className="w-full rounded-xl border border-[#dccfcc] bg-white px-3 py-2 text-sm text-[#2a1f1f] outline-none focus:border-[#8f2436]"
          >
            <option value="general">Umum</option>
            <option value="emergency">Dana Darurat</option>
            <option value="savings">Tabungan</option>
            <option value="investment">Investasi</option>
          </select>
        </div>
      </div>

      {values.type === "bank" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="acc-bank"
              className="mb-1 block text-sm font-medium text-[#4a3a3a]"
            >
              Nama Bank
            </label>
            <input
              id="acc-bank"
              type="text"
              maxLength={60}
              value={values.bank_name}
              onChange={(e) => set("bank_name", e.target.value)}
              className="w-full rounded-xl border border-[#dccfcc] bg-white px-3 py-2 text-sm text-[#2a1f1f] outline-none focus:border-[#8f2436]"
            />
          </div>
          <div>
            <label
              htmlFor="acc-number"
              className="mb-1 block text-sm font-medium text-[#4a3a3a]"
            >
              Nomor Rekening
            </label>
            <input
              id="acc-number"
              type="text"
              maxLength={30}
              value={values.account_number}
              onChange={(e) => set("account_number", e.target.value)}
              className="w-full rounded-xl border border-[#dccfcc] bg-white px-3 py-2 text-sm text-[#2a1f1f] outline-none focus:border-[#8f2436]"
            />
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor="acc-balance"
          className="mb-1 block text-sm font-medium text-[#4a3a3a]"
        >
          Saldo Awal
        </label>
        <MoneyInput
          id="acc-balance"
          value={values.initial_balance}
          onChange={(v) => set("initial_balance", v)}
        />
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      <div className="grid grid-cols-2 gap-2 sm:flex">
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 rounded-xl bg-[#6f1d2a] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#54131e] disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-xl border border-[#dccfcc] px-4 py-2 text-sm font-medium text-[#4a3a3a] transition-colors hover:bg-[#fbf7f6]"
        >
          Batal
        </button>
      </div>
    </form>
  );
}

export function AccountManager({
  accounts,
  onboarding = false,
}: AccountManagerProps) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(onboarding);
  const [editing, setEditing] = useState<AccountFormState | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleActiveChange(a: AccountBalance) {
    const action =
      a.is_active
        ? "menonaktifkan"
        : "mengaktifkan kembali";
    if (!window.confirm(`Yakin ${action} sumber dana "${a.name}"?`)) return;
    setError(null);
    const result = await setAccountActive(a.id, !a.is_active);
    if (!result.ok) setError(result.error);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {onboarding && accounts.length === 0 && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <p className="font-semibold">Selamat datang!</p>
          <p className="mt-1">
            Tambahkan minimal satu dompet atau rekening agar transaksi bisa
            dicatat.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-[#2a1f1f]">Daftar Sumber Dana</h2>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="min-h-11 rounded-xl bg-[#6f1d2a] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#54131e]"
        >
          + Tambah Sumber Dana
        </button>
      </div>

      {formOpen && (
        <div className="rounded-xl border border-[#eadfdd] bg-white p-4 shadow-sm">
          <AccountForm editing={null} onClose={() => setFormOpen(false)} />
        </div>
      )}

      {editing && (
        <div className="rounded-xl border border-[#eadfdd] bg-white p-4 shadow-sm">
          <AccountForm
            key={editing.id ?? "new"}
            editing={editing}
            onClose={() => setEditing(null)}
          />
        </div>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      <div className="overflow-hidden rounded-xl border border-[#eadfdd] bg-white shadow-sm">
        <ul className="divide-y divide-[#efe3e1]">
          {accounts.map((a) => (
            <li
              key={a.id}
              className="flex flex-col items-stretch justify-between gap-3 p-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#2a1f1f]">
                  {a.name}{" "}
                  <span className="ml-1 rounded-full bg-[#f6eeee] px-2 py-0.5 text-xs font-medium text-[#6a5a5a]">
                    {a.type === "bank" ? a.bank_name ?? "Bank" : "Dompet"}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-[#7a6a6a]">
                  {ALLOCATION_LABELS[a.allocation] ?? a.allocation} Â·{" "}
                  {a.is_active ? "Aktif" : "Nonaktif"}
                  {a.account_number ? ` Â· No. ${a.account_number}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 sm:shrink-0 sm:justify-end">
                <span className="text-sm font-semibold text-[#2a1f1f]">
                  {a.is_active ? formatRupiah(Number(a.balance) || 0) : "-"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditing({
                      id: a.id,
                      name: a.name,
                      type: a.type,
                      bank_name: a.bank_name ?? "",
                      account_number: a.account_number ?? "",
                      allocation: a.allocation,
                      initial_balance: String(Number(a.initial_balance) || 0),
                      is_active: a.is_active,
                    });
                    setFormOpen(false);
                  }}
                  className="rounded-xl border border-[#dccfcc] px-2 py-1 text-xs text-[#6a5a5a] transition-colors hover:bg-[#fbf7f6]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleActiveChange(a)}
                  className={`rounded-xl border px-2 py-1 text-xs transition-colors ${
                    a.is_active
                      ? "border-red-300 text-red-600 hover:bg-red-50"
                      : "border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                  }`}
                >
                  {a.is_active ? "Nonaktifkan" : "Aktifkan"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

