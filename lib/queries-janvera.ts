import { createClient } from "@/lib/supabase/server";
import { isLocalMode } from "@/lib/runtime-mode";
import { readDemoState } from "@/lib/demo-state";
import { monthStartIso, todayIsoJakarta, type Bill, type BudgetRow, type Profile, type RecurringTransaction, type SavingsGoal, type SavingsGoalEntry } from "@/lib/janvera";
import { getJakartaMonthRange } from "@/lib/format";

function isMissingTable(error: unknown): boolean {
  const msg = String((error as { message?: string })?.message ?? error ?? "").toLowerCase();
  return msg.includes("does not exist") || msg.includes("relation") || msg.includes("schema cache") || msg.includes("could not find the table") || msg.includes("column");
}

export async function getProfile(userId: string, email?: string | null): Promise<Profile> {
  const fallback: Profile = {
    id: userId,
    full_name: email?.split("@")[0] ?? "Pengguna JANVÉRA",
    avatar_id: "coin",
    avatar_url: null,
    tagline: null,
  };
  if (await isLocalMode()) {
    const s = await readDemoState();
    return { ...fallback, ...s.profile, id: userId };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_id, avatar_url, tagline")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    // columns may not exist yet if extension not applied; try base columns
    const base = await supabase.from("profiles").select("id, full_name").eq("id", userId).maybeSingle();
    if (base.error) return fallback;
    const row = (base.data ?? {}) as Partial<Profile>;
    return { ...fallback, full_name: row.full_name ?? fallback.full_name };
  }
  const row = (data ?? {}) as Partial<Profile>;
  return {
    id: userId,
    full_name: row.full_name ?? fallback.full_name,
    avatar_id: row.avatar_id ?? "coin",
    avatar_url: row.avatar_url ?? null,
    tagline: row.tagline ?? null,
  };
}

export async function getBudgets(userId: string, month = monthStartIso()): Promise<BudgetRow[]> {
  if (await isLocalMode()) {
    const s = await readDemoState();
    return s.budgets.filter((b) => b.month === month);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("budgets").select("*").eq("user_id", userId).eq("month", month);
  if (error) { if (isMissingTable(error)) return []; throw error; }
  return (data ?? []) as BudgetRow[];
}

export async function getSavingsGoals(userId: string): Promise<SavingsGoal[]> {
  if (await isLocalMode()) return (await readDemoState()).goals.sort((a,b)=>+new Date(b.created_at)-+new Date(a.created_at));
  const supabase = await createClient();
  const { data, error } = await supabase.from("savings_goals").select("*").eq("user_id", userId).order("created_at", { ascending: false });
  if (error) { if (isMissingTable(error)) return []; throw error; }
  return (data ?? []) as SavingsGoal[];
}

export async function getGoalEntries(userId: string, goalId?: string): Promise<SavingsGoalEntry[]> {
  if (await isLocalMode()) {
    let rows = (await readDemoState()).goalEntries;
    if (goalId) rows = rows.filter((r) => r.goal_id === goalId);
    return rows.sort((a,b)=>+new Date(b.entry_at)-+new Date(a.entry_at));
  }
  const supabase = await createClient();
  let q = supabase.from("savings_goal_entries").select("*").eq("user_id", userId).order("entry_at", { ascending: false });
  if (goalId) q = q.eq("goal_id", goalId);
  const { data, error } = await q;
  if (error) { if (isMissingTable(error)) return []; throw error; }
  return (data ?? []) as SavingsGoalEntry[];
}

export async function getBills(userId: string): Promise<Bill[]> {
  if (await isLocalMode()) return (await readDemoState()).bills.sort((a,b)=>a.due_date.localeCompare(b.due_date));
  const supabase = await createClient();
  const { data, error } = await supabase.from("bills").select("*").eq("user_id", userId).order("due_date", { ascending: true });
  if (error) { if (isMissingTable(error)) return []; throw error; }
  return (data ?? []) as Bill[];
}

export async function getRecurring(userId: string): Promise<RecurringTransaction[]> {
  if (await isLocalMode()) return (await readDemoState()).recurring.sort((a,b)=>a.next_run_date.localeCompare(b.next_run_date));
  const supabase = await createClient();
  const { data, error } = await supabase.from("recurring_transactions").select("*").eq("user_id", userId).order("next_run_date", { ascending: true });
  if (error) { if (isMissingTable(error)) return []; throw error; }
  return (data ?? []) as RecurringTransaction[];
}

export async function getMonthlyExpenseByCategory(userId: string, month = monthStartIso()) {
  const { start, end } = getJakartaMonthRange(0, 1);
  return { start: start.toISOString(), end: end.toISOString(), month };
}

export function billStatus(bill: Bill): "paid" | "overdue" | "due_soon" | "upcoming" {
  if (bill.is_paid) return "paid";
  const today = todayIsoJakarta();
  if (bill.due_date < today) return "overdue";
  const due = new Date(`${bill.due_date}T00:00:00+07:00`).getTime();
  const now = new Date(`${today}T00:00:00+07:00`).getTime();
  const days = Math.round((due - now) / 86400000);
  if (days <= (bill.reminder_days ?? 3)) return "due_soon";
  return "upcoming";
}
