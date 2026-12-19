"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  createTransactionSchema,
  type CreateTransactionInput,
} from "@/lib/schemas/transactions";
import { createClient } from "@/lib/supabase/server";
import { DEMO_USER_ID } from "@/lib/demo";
import { isLocalMode } from "@/lib/runtime-mode";
import { readDemoState, writeDemoState } from "@/lib/demo-state";
import {
  getDemoAccounts,
  getDemoCategories,
  getDemoTransactions,
} from "@/lib/demo-store";
import type { TransactionWithRelations } from "@/lib/queries";
import type { ActionResult } from "@/lib/actions/types";

function revalidateTransactionPaths() {
  for (const path of ["/ringkasan", "/transaksi", "/pemasukan", "/pengeluaran", "/analisis", "/kalender", "/laporan", "/sumber-dana"]) {
    revalidatePath(path);
  }
}

/** Mengosongkan transaksi dan transfer milik akun aktif saja. */
export async function clearOwnTransactions(): Promise<ActionResult> {
  if (await isLocalMode()) {
    const state = await readDemoState();
    const current = await getDemoTransactions();
    state.customTransactions = [];
    state.deletedTransactionIds = Array.from(
      new Set([...state.deletedTransactionIds, ...current.map((transaction) => transaction.id)]),
    );
    await writeDemoState(state);
    revalidateTransactionPaths();
    return { ok: true };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };

  const { error: transactionError } = await supabase
    .from("transactions")
    .delete()
    .eq("user_id", user.id);
  if (transactionError) return { ok: false, error: transactionError.message };

  // Transfer adalah tabel terpisah pada schema JANVÉRA.
  const { error: transferError } = await supabase
    .from("transfers")
    .delete()
    .eq("user_id", user.id);
  if (transferError && !transferError.message.toLowerCase().includes("relation")) {
    return { ok: false, error: transferError.message };
  }

  revalidateTransactionPaths();
  return { ok: true };
}

function toDate(value: string): Date | null {
  // datetime-local: YYYY-MM-DDTHH:mm — selalu ditafsirkan sebagai WIB.
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isColumnError(error: { message?: string }): boolean {
  const msg = (error.message ?? "").toLowerCase();
  return msg.includes("column") || msg.includes("schema cache");
}

async function buildDemoTransaction(
  id: string,
  input: CreateTransactionInput,
  amount: number,
  transactionAt: string,
): Promise<TransactionWithRelations | null> {
  const accounts = await getDemoAccounts();
  const categories = await getDemoCategories();
  const account = accounts.find((a) => a.id === input.account_id);
  const category = categories.find((c) => c.id === input.category_id);
  if (!account || !category) return null;

  return {
    id,
    user_id: DEMO_USER_ID,
    type: input.type,
    amount,
    account_id: input.account_id,
    category_id: input.category_id,
    transaction_at: transactionAt,
    title: input.title?.trim() || null,
    payment_method: input.payment_method || null,
    receipt_url: input.receipt_url ?? null,
    receipt_name: input.receipt_name ?? null,
    note: input.note || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    accounts: {
      id: account.id,
      name: account.name,
      type: account.type,
      bank_name: account.bank_name,
      allocation: account.allocation,
    },
    categories: {
      id: category.id,
      name: category.name,
      type: category.type,
      sort_order: category.sort_order,
    },
  };
}

export async function createTransaction(
  input: CreateTransactionInput,
): Promise<ActionResult> {
  const parsed = createTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  }

  const amount = Math.trunc(Number(parsed.data.amount));
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return { ok: false, error: "Nominal tidak valid" };
  }
  const transactionAt = toDate(parsed.data.transaction_at);
  if (!transactionAt) {
    return { ok: false, error: "Tanggal & jam tidak valid" };
  }

  if (await isLocalMode()) {
    const record = await buildDemoTransaction(
      randomUUID(),
      parsed.data,
      amount,
      transactionAt.toISOString(),
    );
    if (!record) return { ok: false, error: "Sumber dana atau kategori tidak ditemukan" };
    const state = await readDemoState();
    state.customTransactions.push(record);
    await writeDemoState(state);
    revalidateTransactionPaths();
    return { ok: true };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Tidak terautentikasi" };

  const basePayload = {
    user_id: user.id,
    type: parsed.data.type,
    amount,
    account_id: parsed.data.account_id,
    category_id: parsed.data.category_id,
    transaction_at: transactionAt.toISOString(),
    note: parsed.data.note || null,
  };
  const { error } = await supabase.from("transactions").insert({
    ...basePayload,
    title: parsed.data.title?.trim() || null,
    payment_method: parsed.data.payment_method || null,
    receipt_url: parsed.data.receipt_url ?? null,
    receipt_name: parsed.data.receipt_name ?? null,
  });

  if (error) {
    // Migrasi belum dijalankan: tetap simpan data inti dengan skema lama.
    if (isColumnError(error)) {
      const legacy = await supabase.from("transactions").insert(basePayload);
      if (legacy.error) return { ok: false, error: legacy.error.message };
    } else {
      return { ok: false, error: error.message };
    }
  }

  revalidateTransactionPaths();
  return { ok: true };
}

export async function updateTransaction(
  id: string,
  input: CreateTransactionInput,
): Promise<ActionResult> {
  const parsed = createTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  }
  const amount = Math.trunc(Number(parsed.data.amount));
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return { ok: false, error: "Nominal tidak valid" };
  }
  const transactionAt = toDate(parsed.data.transaction_at);
  if (!transactionAt) return { ok: false, error: "Tanggal & jam tidak valid" };

  if (await isLocalMode()) {
    const record = await buildDemoTransaction(
      id,
      parsed.data,
      amount,
      transactionAt.toISOString(),
    );
    if (!record) return { ok: false, error: "Sumber dana atau kategori tidak ditemukan" };
    const state = await readDemoState();
    const index = state.customTransactions.findIndex((t) => t.id === id);
    if (index >= 0) state.customTransactions[index] = record;
    else state.customTransactions.push(record);
    state.deletedTransactionIds = state.deletedTransactionIds.filter((x) => x !== id);
    await writeDemoState(state);
    revalidateTransactionPaths();
    return { ok: true };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };

  const basePayload = {
    type: parsed.data.type,
    amount,
    account_id: parsed.data.account_id,
    category_id: parsed.data.category_id,
    transaction_at: transactionAt.toISOString(),
    note: parsed.data.note || null,
  };
  const { error } = await supabase
    .from("transactions")
    .update({
      ...basePayload,
      title: parsed.data.title?.trim() || null,
      payment_method: parsed.data.payment_method || null,
      receipt_url: parsed.data.receipt_url ?? null,
      receipt_name: parsed.data.receipt_name ?? null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (isColumnError(error)) {
      const legacy = await supabase
        .from("transactions")
        .update(basePayload)
        .eq("id", id)
        .eq("user_id", user.id);
      if (legacy.error) return { ok: false, error: legacy.error.message };
    } else {
      return { ok: false, error: error.message };
    }
  }

  revalidateTransactionPaths();
  return { ok: true };
}

export async function deleteTransactionById(id: string): Promise<ActionResult> {
  if (!id) return { ok: false, error: "ID transaksi tidak ditemukan" };

  if (await isLocalMode()) {
    const state = await readDemoState();
    state.customTransactions = state.customTransactions.filter((t) => t.id !== id);
    if (!state.deletedTransactionIds.includes(id)) {
      state.deletedTransactionIds.push(id);
    }
    await writeDemoState(state);
    revalidateTransactionPaths();
    return { ok: true };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidateTransactionPaths();
  return { ok: true };
}

/**Kompatibilitas dengan form action lama yang mengirim FormData. */
export async function deleteTransaction(formData: FormData) {
  await deleteTransactionById(String(formData.get("id") ?? ""));
}
