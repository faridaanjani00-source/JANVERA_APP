import { createClient } from "@/lib/supabase/server";
import { getJakartaMonthRange } from "@/lib/format";
import { isLocalMode } from "@/lib/runtime-mode";
import {
  getDemoAccounts,
  getDemoCashFlow,
  getDemoCategories,
  getDemoExpenseDistribution,
  getDemoReferenceIncome,
  getDemoSettings,
  getDemoTransactions,
} from "@/lib/demo-store";

export type AccountType = "wallet" | "bank";
export type AccountAllocation = "general" | "emergency" | "savings" | "investment";
export type TransactionType = "income" | "expense";

export interface AccountBalance {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  bank_name: string | null;
  account_number: string | null;
  allocation: AccountAllocation;
  initial_balance: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  balance: number;
}

export interface Category {
  id: string;
  user_id: string | null;
  name: string;
  type: TransactionType;
  sort_order: number;
  icon?: string | null;
}

export interface TransactionWithRelations {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string;
  type: TransactionType;
  amount: number;
  transaction_at: string;
  title?: string | null;
  payment_method?: string | null;
  receipt_url?: string | null;
  receipt_name?: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
  accounts:
    | {
        id: string;
        name: string;
        type: AccountType;
        bank_name: string | null;
        allocation: AccountAllocation;
      }
    | null;
  categories:
    | {
        id: string;
        name: string;
        type: TransactionType;
        sort_order: number;
      }
    | null;
}

export interface CashFlowRow {
  month: number;
  income: number;
  expense: number;
}

export interface ExpenseDistributionRow {
  category: string;
  total: number;
  percentage: number;
}

export interface FinancialSettings {
  user_id: string;
  emergency_min_months: number;
  emergency_max_months: number;
  savings_multiplier: number;
  income_basis_months: number;
}

export interface TransactionFilters {
  type?: TransactionType;
  category_id?: string;
  account_id?: string;
  search?: string;
  start?: string;
  end?: string;
  limit?: number;
}

export async function getAccountsWithBalance(
  userId: string,
): Promise<AccountBalance[]> {
  if (await isLocalMode()) return getDemoAccounts();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("account_balances")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  // Tetap tampilkan halaman kosong ketika schema Supabase belum dipasang.
  // Setelah schema tersedia, error lain tetap dilaporkan agar tidak disamarkan.
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("does not exist") || message.includes("schema cache") || message.includes("relation")) {
      return [];
    }
    throw error;
  }
  return (data ?? []) as AccountBalance[];
}

export async function getCategories(
  userId: string,
): Promise<Category[]> {
  if (await isLocalMode()) return await getDemoCategories();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, user_id, name, type, sort_order, icon")
    .or(`user_id.eq.${userId},user_id.is.null`)
    .order("sort_order", { ascending: true });

  if (error) {
    // Kolom icon baru mungkin belum ada sebelum migrasi dijalankan.
    const base = await supabase
      .from("categories")
      .select("id, user_id, name, type, sort_order")
      .or(`user_id.eq.${userId},user_id.is.null`)
      .order("sort_order", { ascending: true });
    if (base.error) {
      const message = base.error.message.toLowerCase();
      if (message.includes("does not exist") || message.includes("schema cache") || message.includes("relation")) {
        return [];
      }
      throw base.error;
    }
    return (base.data ?? []) as Category[];
  }
  return (data ?? []) as Category[];
}

export async function getFinancialSettings(
  userId: string,
): Promise<FinancialSettings> {
  if (await isLocalMode()) return getDemoSettings(userId);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("financial_settings")
    .select(
      "user_id, emergency_min_months, emergency_max_months, savings_multiplier, income_basis_months",
    )
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("does not exist") || message.includes("schema cache") || message.includes("relation")) {
      return {
        user_id: userId,
        emergency_min_months: 3,
        emergency_max_months: 6,
        savings_multiplier: 24,
        income_basis_months: 3,
      };
    }
    throw error;
  }
  return (
    (data ?? {
      user_id: userId,
      emergency_min_months: 3,
      emergency_max_months: 6,
      savings_multiplier: 24,
      income_basis_months: 3,
    }) as FinancialSettings
  );
}

export async function getTransactions(
  userId: string,
  filters: TransactionFilters = {},
): Promise<TransactionWithRelations[]> {
  if (await isLocalMode()) {
    let rows = await getDemoTransactions();
    if (filters.type) rows = rows.filter((t) => t.type === filters.type);
    if (filters.category_id)
      rows = rows.filter((t) => t.category_id === filters.category_id);
    if (filters.account_id)
      rows = rows.filter((t) => t.account_id === filters.account_id);
    if (filters.start)
      rows = rows.filter((t) => t.transaction_at >= filters.start!);
    if (filters.end) rows = rows.filter((t) => t.transaction_at < filters.end!);
    if (filters.search) {
      const needle = filters.search.toLowerCase();
      rows = rows.filter((t) => (t.note ?? "").toLowerCase().includes(needle));
    }
    return rows.slice(0, filters.limit ?? 50);
  }
  const supabase = await createClient();
  let query = supabase
    .from("transactions")
    .select(
      `
      id, user_id, account_id, category_id, type, amount,
      transaction_at, title, payment_method, receipt_url, receipt_name,
      note, created_at, updated_at,
      accounts (id, name, type, bank_name, allocation),
      categories (id, name, type, sort_order, icon)
    `,
    )
    .eq("user_id", userId);

  if (filters.type) query = query.eq("type", filters.type);
  if (filters.category_id)
    query = query.eq("category_id", filters.category_id);
  if (filters.account_id) query = query.eq("account_id", filters.account_id);
  if (filters.start) query = query.gte("transaction_at", filters.start);
  if (filters.end) query = query.lt("transaction_at", filters.end);
  if (filters.search) {
    query = query.ilike("note", `%${filters.search}%`);
  }

  const { data, error } = await query
    .order("transaction_at", { ascending: false })
    .limit(filters.limit ?? 50);

  if (error) {
    const legacy = supabase
      .from("transactions")
      .select(
        `
        id, user_id, account_id, category_id, type, amount,
        transaction_at, note, created_at, updated_at,
        accounts (id, name, type, bank_name, allocation),
        categories (id, name, type, sort_order)
      `,
      )
      .eq("user_id", userId);
    let legacyQuery = legacy;
    if (filters.type) legacyQuery = legacyQuery.eq("type", filters.type);
    if (filters.category_id) legacyQuery = legacyQuery.eq("category_id", filters.category_id);
    if (filters.account_id) legacyQuery = legacyQuery.eq("account_id", filters.account_id);
    if (filters.start) legacyQuery = legacyQuery.gte("transaction_at", filters.start);
    if (filters.end) legacyQuery = legacyQuery.lt("transaction_at", filters.end);
    if (filters.search) legacyQuery = legacyQuery.ilike("note", `%${filters.search}%`);
    const fallback = await legacyQuery
      .order("transaction_at", { ascending: false })
      .limit(filters.limit ?? 50);
     if (fallback.error) {
       const message = fallback.error.message.toLowerCase();
       if (message.includes("does not exist") || message.includes("schema cache") || message.includes("relation")) {
         return [];
       }
       throw fallback.error;
     }
    return (fallback.data ?? []) as unknown as TransactionWithRelations[];
  }
  return (data ?? []) as unknown as TransactionWithRelations[];
}

export async function getRecentTransactions(
  userId: string,
  limit = 10,
): Promise<TransactionWithRelations[]> {
  return getTransactions(userId, { limit });
}

export async function getMonthlyCashFlow(
  userId: string,
  year: number,
): Promise<CashFlowRow[]> {
  if (await isLocalMode()) return getDemoCashFlow(year);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("monthly_cash_flow", {
    p_year: year,
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("does not exist") || message.includes("schema cache") || message.includes("function")) {
      return [];
    }
    throw error;
  }
  return (data ?? []) as CashFlowRow[];
}

export async function getExpenseDistribution(
  userId: string,
  start: string,
  end: string,
): Promise<ExpenseDistributionRow[]> {
  if (await isLocalMode()) return getDemoExpenseDistribution(start, end);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("expense_distribution", {
    p_start: start,
    p_end: end,
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("does not exist") || message.includes("schema cache") || message.includes("function")) {
      return [];
    }
    throw error;
  }
  return (data ?? []) as ExpenseDistributionRow[];
}

export async function getReferenceIncome(
  userId: string,
  months: number,
): Promise<number> {
  if (await isLocalMode()) return getDemoReferenceIncome(months);
  const supabase = await createClient();
  // N bulan kalender terakhir, dihitung dalam zona Asia/Jakarta.
  const { start, end } = getJakartaMonthRange(0, Math.max(1, months));

  const { data, error } = await supabase
    .from("transactions")
    .select("type, amount, transaction_at")
    .eq("user_id", userId)
    .gte("transaction_at", start.toISOString())
    .lt("transaction_at", end.toISOString());

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("does not exist") || message.includes("schema cache") || message.includes("relation")) {
      return 0;
    }
    throw error;
  }

  const income = ((data ?? []) as { type: string; amount: number }[])
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  return months > 0 ? income / months : 0;
}
