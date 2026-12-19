"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { accountSchema } from "@/lib/schemas/accounts";
import { createClient } from "@/lib/supabase/server";
import { DEMO_USER_ID } from "@/lib/demo";
import { isLocalMode } from "@/lib/runtime-mode";
import { readDemoState, writeDemoState } from "@/lib/demo-state";
import { getDemoAccounts } from "@/lib/demo-store";
import type { AccountBalance } from "@/lib/queries";
import type { ActionResult } from "@/lib/actions/types";

function revalidateAccountPaths() {
  revalidatePath("/sumber-dana");
  revalidatePath("/ringkasan");
  revalidatePath("/analisis");
}

async function upsertDemoAccount(
  id: string,
  patch: Partial<AccountBalance>,
): Promise<ActionResult> {
  const state = await readDemoState();
  const existing =
    state.customAccounts.find((a) => a.id === id) ??
    (await getDemoAccounts()).find((a) => a.id === id);

  if (!existing) return { ok: false, error: "Sumber dana tidak ditemukan" };

  const cleanPatch = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  ) as Partial<AccountBalance>;

  const updated: AccountBalance = {
    ...existing,
    ...cleanPatch,
    id,
    user_id: DEMO_USER_ID,
    updated_at: new Date().toISOString(),
  };

  const index = state.customAccounts.findIndex((a) => a.id === id);
  if (index >= 0) state.customAccounts[index] = updated;
  else state.customAccounts.push(updated);
  if (updated.is_active) {
    state.deletedAccountIds = state.deletedAccountIds.filter((x) => x !== id);
  }

  await writeDemoState(state);
  revalidateAccountPaths();
  return { ok: true };
}

export async function createAccount(input: unknown): Promise<ActionResult> {
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  }

  if (await isLocalMode()) {
    const now = new Date().toISOString();
    const account: AccountBalance = {
      id: randomUUID(),
      user_id: DEMO_USER_ID,
      name: parsed.data.name,
      type: parsed.data.type,
      bank_name: parsed.data.bank_name || null,
      account_number: parsed.data.account_number || null,
      allocation: parsed.data.allocation,
      initial_balance: parsed.data.initial_balance,
      is_active: true,
      created_at: now,
      updated_at: now,
      balance: parsed.data.initial_balance,
    };
    const state = await readDemoState();
    state.customAccounts.push(account);
    await writeDemoState(state);
    revalidateAccountPaths();
    return { ok: true };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };

  const { error } = await supabase.from("accounts").insert({
    user_id: user.id,
    name: parsed.data.name,
    type: parsed.data.type,
    bank_name: parsed.data.bank_name || null,
    account_number: parsed.data.account_number || null,
    allocation: parsed.data.allocation,
    initial_balance: parsed.data.initial_balance,
  });

  if (error) return { ok: false, error: error.message };

  revalidateAccountPaths();
  return { ok: true };
}

const updateAccountSchema = accountSchema.partial().extend({
  id: z.string().uuid(),
});

export async function updateAccount(
  id: string,
  input: Record<string, unknown>,
): Promise<ActionResult> {
  const parsed = updateAccountSchema.safeParse({ id, ...input });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  }

  if (await isLocalMode()) {
    return upsertDemoAccount(id, {
      name: parsed.data.name,
      type: parsed.data.type,
      bank_name: parsed.data.bank_name || null,
      account_number: parsed.data.account_number || null,
      allocation: parsed.data.allocation,
      initial_balance: parsed.data.initial_balance,
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };

  const { error } = await supabase
    .from("accounts")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      bank_name: parsed.data.bank_name || null,
      account_number: parsed.data.account_number || null,
      allocation: parsed.data.allocation,
      initial_balance: parsed.data.initial_balance,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidateAccountPaths();
  return { ok: true };
}

export async function setAccountActive(
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  if (await isLocalMode()) {
    return upsertDemoAccount(id, { is_active: isActive });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };

  const { error } = await supabase
    .from("accounts")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidateAccountPaths();
  return { ok: true };
}

export async function deactivateAccount(id: string) {
  await setAccountActive(id, false);
}
