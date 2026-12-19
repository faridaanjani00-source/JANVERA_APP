import { createClient } from "@/lib/supabase/server";
import { isLocalMode } from "@/lib/runtime-mode";
import { readDemoState } from "@/lib/demo-state";
import {
  monthStartIso,
  todayIsoJakarta,
  type AccentPreference,
  type Bill,
  type BudgetRow,
  type GenderOption,
  type LanguagePreference,
  type Profile,
  type RecurringTransaction,
  type SavingsGoal,
  type SavingsGoalEntry,
  type ThemePreference,
} from "@/lib/janvera";
import { getJakartaMonthRange } from "@/lib/format";

function isMissingTable(error: unknown): boolean {
  const msg = String((error as { message?: string })?.message ?? error ?? "").toLowerCase();
  return (
    msg.includes("does not exist") ||
    msg.includes("relation") ||
    msg.includes("schema cache") ||
    msg.includes("could not find the table") ||
    msg.includes("column")
  );
}

const VALID_THEMES: ThemePreference[] = ["light", "dark", "system"];
const VALID_ACCENTS: AccentPreference[] = ["burgundy", "dusty-rose", "soft-pink", "soft-peach", "cream"];
const VALID_LANGS: LanguagePreference[] = ["id", "en"];
const VALID_GENDERS: GenderOption[] = ["female", "male", "other"];

function sanitizeProfile(userId: string, row: Partial<Profile>, fallback: Profile): Profile {
  return {
    id: userId,
    full_name: row.full_name ?? fallback.full_name,
    avatar_id: row.avatar_id || "coin",
    avatar_url: row.avatar_url ?? null,
    tagline: row.tagline ?? null,
    phone: row.phone ?? null,
    birth_date: row.birth_date ?? null,
    gender: row.gender && VALID_GENDERS.includes(row.gender) ? row.gender : null,
    theme: row.theme && VALID_THEMES.includes(row.theme) ? row.theme : "light",
    accent: row.accent && VALID_ACCENTS.includes(row.accent) ? row.accent : "burgundy",
    language: row.language && VALID_LANGS.includes(row.language) ? row.language : "id",
    notif_app: typeof row.notif_app === "boolean" ? row.notif_app : true,
    notif_bills: typeof row.notif_bills === "boolean" ? row.notif_bills : true,
    notif_budget: typeof row.notif_budget === "boolean" ? row.notif_budget : true,
    notif_recurring: typeof row.notif_recurring === "boolean" ? row.notif_recurring : true,
    deletion_requested_at: row.deletion_requested_at ?? null,
  };
}

export async function getProfile(userId: string, email?: string | null): Promise<Profile> {
  const fallback: Profile = {
    id: userId,
    full_name: email?.split("@")[0] ?? "Pengguna JANVÉRA",
    avatar_id: "coin",
    avatar_url: null,
    tagline: null,
    phone: null,
    birth_date: null,
    gender: null,
    theme: "light",
    accent: "burgundy",
    language: "id",
    notif_app: true,
    notif_bills: true,
    notif_budget: true,
    notif_recurring: true,
    deletion_requested_at: null,
  };
  if (await isLocalMode()) {
    const s = await readDemoState();
    return sanitizeProfile(userId, s.profile, fallback);
  }
  const supabase = await createClient();
  const fullSelect =
    "id, full_name, avatar_id, avatar_url, tagline, phone, birth_date, gender, theme, accent, language, notif_app, notif_bills, notif_budget, notif_recurring, deletion_requested_at";
  const { data, error } = await supabase
    .from("profiles")
    .select(fullSelect)
    .eq("id", userId)
    .maybeSingle();
  if (!error) {
    return sanitizeProfile(userId, (data ?? {}) as Partial<Profile>, fallback);
  }
  // Fallback bertahap bila migrasi tambahan belum dijalankan di database
  const ext = await supabase
    .from("profiles")
    .select("id, full_name, avatar_id, avatar_url, tagline")
    .eq("id", userId)
    .maybeSingle();
  if (!ext.error) {
    return sanitizeProfile(userId, (ext.data ?? {}) as Partial<Profile>, fallback);
  }
  const base = await supabase.from("profiles").select("id, full_name").eq("id", userId).maybeSingle();
  if (base.error) return fallback;
  return sanitizeProfile(userId, (base.data ?? {}) as Partial<Profile>, fallback);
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
