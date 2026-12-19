"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { createTransaction, updateTransaction } from "@/lib/actions/transactions";
import { createCategory } from "@/lib/actions/categories";
import { CATEGORY_ICONS } from "@/lib/category-icons";
import {
  createTransactionSchema,
  PAYMENT_METHODS,
  type CreateTransactionInput,
} from "@/lib/schemas/transactions";
import { formatRupiah, getJakartaDateTimeLocal, toJakartaDateTimeLocal } from "@/lib/format";
import { MoneyInput } from "@/components/MoneyInput";
import type {
  AccountBalance,
  Category,
  TransactionType,
  TransactionWithRelations,
} from "@/lib/queries";

type TransactionFormValues = z.input<typeof createTransactionSchema>;

interface TransactionFormProps {
  type: TransactionType;
  accounts: AccountBalance[];
  categories: Category[];
  transaction?: TransactionWithRelations | null;
  onDone?: () => void;
}

const ACCEPTED_RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

async function compressReceipt(file: File): Promise<string> {
  if (file.type === "application/pdf") {
    if (file.size > 2_000_000) throw new Error("PDF struk maksimal 2MB.");
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Struk gagal dibaca."));
      reader.readAsDataURL(file);
    });
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Struk gagal dibaca."));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Format gambar struk tidak didukung."));
    img.src = dataUrl;
  });
  const maxSide = 480;
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pengolahan gambar.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const output = canvas.toDataURL("image/jpeg", 0.62);
  if (output.length > 220_000) throw new Error("Struk terlalu besar setelah dikompresi.");
  return output;
}

export function TransactionForm({
  type,
  accounts,
  categories,
  transaction,
  onDone,
}: TransactionFormProps) {
  const router = useRouter();
  const [receiptInputKey, setReceiptInputKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(transaction?.receipt_url ?? null);
  const [receiptName, setReceiptName] = useState<string | null>(transaction?.receipt_name ?? null);
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customIcon, setCustomIcon] = useState<string>("✨");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const isEdit = Boolean(transaction?.id);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(createTransactionSchema),
    defaultValues: {
      type: transaction?.type ?? type,
      amount: transaction ? String(transaction.amount) : "",
      account_id: transaction?.account_id ?? "",
      category_id: transaction?.category_id ?? "",
      transaction_at: "",
      title: transaction?.title ?? "",
      payment_method: transaction?.payment_method ?? "",
      note: transaction?.note ?? "",
      receipt_url: transaction?.receipt_url ?? null,
      receipt_name: transaction?.receipt_name ?? null,
    },
  });

  useEffect(() => {
    setValue("type", type);
    if (!isEdit) setValue("transaction_at", getJakartaDateTimeLocal());
  }, [type, isEdit, setValue]);

  useEffect(() => {
    if (!transaction) return;
    setValue("amount", String(transaction.amount));
    setValue("account_id", transaction.account_id);
    setValue("category_id", transaction.category_id);
    setValue("type", transaction.type);
    setValue("title", transaction.title ?? "");
    setValue("payment_method", transaction.payment_method ?? "");
    setValue("note", transaction.note ?? "");
    setValue("transaction_at", toJakartaDateTimeLocal(transaction.transaction_at));
    setValue("receipt_url", transaction.receipt_url ?? null);
    setValue("receipt_name", transaction.receipt_name ?? null);
  }, [transaction, setValue]);

  const amount = useWatch({ control, name: "amount" });
  const accountId = useWatch({ control, name: "account_id" });
  const amountNum = Number(amount);
  const selectedAccount = accounts.find((a) => a.id === accountId);
  const balance = selectedAccount ? Number(selectedAccount.balance) : 0;

  async function onReceiptChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    setReceiptError(null);
    if (!ACCEPTED_RECEIPT_TYPES.includes(file.type)) {
      setReceiptError("Struk harus berupa JPG, PNG, WEBP, atau PDF.");
      return;
    }
    if (file.size > 5_000_000) {
      setReceiptError("Ukuran struk maksimal 5MB.");
      return;
    }
    try {
      const compressed = await compressReceipt(file);
      setReceiptUrl(compressed);
      setReceiptName(file.name);
      setValue("receipt_url", compressed);
      setValue("receipt_name", file.name);
    } catch (e) {
      setReceiptError(e instanceof Error ? e.message : "Struk gagal diproses.");
    }
  }

  function removeReceipt() {
    setReceiptUrl(null);
    setReceiptName(null);
    setValue("receipt_url", null);
    setValue("receipt_name", null);
    setReceiptInputKey((k) => k + 1);
  }

  async function addCustomCategory() {
    if (!customName.trim()) return;
    setCreatingCategory(true);
    setError(null);
    const result = await createCategory({ name: customName, type, icon: customIcon });
    setCreatingCategory(false);
    if (!result.ok) { setError(result.error); return; }
    setValue("category_id", result.category!.id, { shouldValidate: true });
    setCustomName("");
    setCustomOpen(false);
    router.refresh();
  }

  async function onSubmit(data: TransactionFormValues) {
    setError(null);
    const input: CreateTransactionInput = {
      type: data.type,
      amount: data.amount,
      account_id: data.account_id,
      category_id: data.category_id,
      transaction_at: data.transaction_at,
      title: data.title?.trim() || undefined,
      payment_method: data.payment_method || undefined,
      note: data.note ?? undefined,
      receipt_url: receiptUrl,
      receipt_name: receiptName,
    };
    const result = transaction?.id
      ? await updateTransaction(transaction.id, input)
      : await createTransaction(input);

    if (!result.ok) { setError(result.error); return; }

    if (!isEdit) {
      reset({
        ...input,
        amount: "",
        title: "",
        note: "",
        receipt_url: null,
        receipt_name: null,
        transaction_at: getJakartaDateTimeLocal(),
      });
      clearErrors();
      removeReceipt();
    }
    onDone?.();
    router.refresh();
  }

  const categoryOptions = categories.filter((c) => c.type === type);

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 rounded-xl border border-[#eadfdd] bg-white p-4 shadow-sm md:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#2a1f1f]">
            {isEdit ? "Ubah Transaksi" : type === "expense" ? "Catat Pengeluaran" : "Catat Pemasukan"}
          </h2>
          <p className="mt-1 text-sm text-[#7a6a6a]">Gunakan format Rupiah, mis. Rp 9.000.000,-</p>
        </div>
        {isEdit && onDone && (
          <button type="button" onClick={onDone} className="janvera-btn-secondary !px-3 !py-1.5 !text-xs">
            Batal
          </button>
        )}
      </div>

      <div>
        <label htmlFor="tx-title" className="janvera-label">Nama transaksi</label>
        <input
          id="tx-title"
          {...register("title")}
          maxLength={120}
          placeholder="Contoh: Belanja bulanan di pasar"
          className="janvera-input"
        />
        {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
      </div>

      <div>
        <label htmlFor="amount" className="mb-1 block text-sm font-medium text-[#4a3a3a]">Nominal</label>
        <MoneyInput
          id="amount"
          value={amount ?? ""}
          onChange={(v) => setValue("amount", v, { shouldValidate: true })}
        />
        {errors.amount && <p className="mt-1 text-xs text-red-600">{errors.amount.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="account_id" className="janvera-label">Sumber dana</label>
          <select id="account_id" {...register("account_id")} className="janvera-input">
            <option value="">Pilih sumber dana</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id} disabled={!a.is_active && !isEdit}>
                {a.name}{a.type === "bank" ? ` (${a.bank_name ?? ""})` : ""}{a.is_active ? "" : " (nonaktif)"}
              </option>
            ))}
          </select>
          {errors.account_id && <p className="mt-1 text-xs text-red-600">{errors.account_id.message}</p>}
        </div>

        <div>
          <label htmlFor="payment_method" className="janvera-label">Metode pembayaran</label>
          <select id="payment_method" {...register("payment_method")} className="janvera-input">
            <option value="">Pilih metode (opsional)</option>
            {PAYMENT_METHODS.map((method) => <option key={method} value={method}>{method}</option>)}
          </select>
        </div>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <label htmlFor="category_id" className="text-sm font-medium text-[#4a3a3a]">Kategori</label>
          <button
            type="button"
            onClick={() => setCustomOpen((v) => !v)}
            className="text-xs font-semibold text-[#8f2436] underline decoration-[#d8b0aa]"
          >
            {customOpen ? "Tutup" : "+ Kategori baru"}
          </button>
        </div>
        <select id="category_id" {...register("category_id")} className="janvera-input">
          <option value="">Pilih kategori</option>
          {categoryOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon ? `${c.icon} ` : ""}{c.name}
            </option>
          ))}
        </select>
        {errors.category_id && <p className="mt-1 text-xs text-red-600">{errors.category_id.message}</p>}

        {customOpen && (
          <div className="mt-3 rounded-xl border border-[#eadfdd] bg-[#fdfaf9] p-3">
            <p className="text-xs font-medium text-[#4a3a3a]">Pilih ikon kategori</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {CATEGORY_ICONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setCustomIcon(icon)}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border text-lg transition ${
                    customIcon === icon ? "border-[#8f2436] bg-[#fff1ef] ring-1 ring-[#8f2436]/20" : "border-[#eadfdd] bg-white hover:bg-[#fbf4f3]"
                  }`}
                >
                  {icon}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Nama kategori baru"
                maxLength={40}
                className="janvera-input"
              />
              <button
                type="button"
                onClick={addCustomCategory}
                disabled={creatingCategory || !customName.trim()}
                className="janvera-btn-primary shrink-0 !px-3 !py-2 !text-xs"
              >
                {creatingCategory ? "..." : "Tambah"}
              </button>
            </div>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="transaction_at" className="janvera-label">Tanggal &amp; waktu</label>
        <input id="transaction_at" type="datetime-local" {...register("transaction_at")} className="janvera-input" />
        {errors.transaction_at ? (
          <p className="mt-1 text-xs text-red-600">{errors.transaction_at.message}</p>
        ) : (
          <p className="mt-1 text-xs text-[#7a6a6a]">Zona waktu Asia/Jakarta (WIB)</p>
        )}
      </div>

      <div>
        <label htmlFor="note" className="janvera-label">Catatan (opsional)</label>
        <input
          id="note"
          type="text"
          maxLength={300}
          {...register("note")}
          placeholder="Catatan transaksi"
          className="janvera-input"
        />
      </div>

      <div className="rounded-xl border border-dashed border-[#dccfcc] bg-[#fdfaf9] p-3">
        <label htmlFor="receipt" className="janvera-label">Upload struk (opsional)</label>
        <p className="mb-2 text-xs text-[#8a7a7a]">JPG, PNG, WEBP, atau PDF · maksimal 5MB</p>
        <input
          key={receiptInputKey}
          id="receipt"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={onReceiptChange}
          className="block w-full text-xs text-[#4a3a3a] file:mr-3 file:rounded-lg file:border-0 file:bg-[#f6ecea] file:px-3 file:py-2 file:font-medium file:text-[#6f1d2a]"
        />
        {receiptError && <p className="mt-2 text-xs text-red-600">{receiptError}</p>}
        {receiptName && (
          <div className="mt-3 flex items-center gap-3 rounded-lg bg-white p-2 ring-1 ring-[#eadfdd]">
            {receiptUrl?.startsWith("data:image") && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={receiptUrl} alt="Pratinjau struk" className="h-12 w-12 rounded object-cover" />
            )}
            <span className="min-w-0 flex-1 truncate text-xs text-[#4a3a3a]">{receiptName}</span>
            <button type="button" onClick={removeReceipt} className="text-xs font-semibold text-[#8f2436]">Hapus</button>
          </div>
        )}
      </div>

      {type === "expense" && amountNum > 0 && accountId && amountNum > balance && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Peringatan: saldo sumber dana tidak cukup (sisa {formatRupiah(balance)}).
        </p>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <button type="submit" disabled={isSubmitting} className="janvera-btn-primary w-full !py-3">
        {isSubmitting ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan Transaksi"}
      </button>
    </form>
  );
}
