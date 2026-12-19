import { getJakartaNowParts } from "@/lib/format";

export type BudgetRow = {
  id: string;
  user_id: string;
  month: string; // yyyy-mm-01
  category_id: string;
  amount: number;
  created_at: string;
  updated_at: string;
};

export type SavingsGoal = {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  target_date: string | null;
  note: string | null;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
};

export type SavingsGoalEntry = {
  id: string;
  user_id: string;
  goal_id: string;
  entry_type: "deposit" | "withdraw";
  amount: number;
  note: string | null;
  entry_at: string;
  created_at: string;
};

export type Bill = {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  due_date: string; // yyyy-mm-dd
  repeat_monthly: boolean;
  reminder_days: number;
  is_paid: boolean;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly";
export type RecurringTransaction = {
  id: string;
  user_id: string;
  type: "income" | "expense";
  amount: number;
  account_id: string;
  category_id: string;
  note: string | null;
  frequency: RecurringFrequency;
  start_date: string; // yyyy-mm-dd
  next_run_date: string; // yyyy-mm-dd
  last_run_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type GenderOption = "female" | "male" | "other";
export type ThemePreference = "light" | "dark" | "system";
export type AccentPreference = "burgundy" | "dusty-rose" | "soft-pink" | "soft-peach" | "cream";
export type LanguagePreference = "id" | "en";

export type Profile = {
  id: string;
  full_name: string;
  avatar_id: string;
  avatar_url: string | null;
  tagline: string | null;
  phone: string | null;
  birth_date: string | null;
  gender: GenderOption | null;
  theme: ThemePreference;
  accent: AccentPreference;
  language: LanguagePreference;
  notif_app: boolean;
  notif_bills: boolean;
  notif_budget: boolean;
  notif_recurring: boolean;
  deletion_requested_at: string | null;
};

export function monthStartIso(offset = 0): string {
  const { year, month } = getJakartaNowParts();
  const d = new Date(Date.UTC(year, month - 1 + offset, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

export function todayIsoJakarta(): string {
  const { year, month, day } = getJakartaNowParts();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${year}-${p(month)}-${p(day)}`;
}

export function addFrequency(dateIso: string, frequency: RecurringFrequency): string {
  const d = new Date(`${dateIso}T00:00:00Z`);
  if (frequency === "daily") d.setUTCDate(d.getUTCDate() + 1);
  if (frequency === "weekly") d.setUTCDate(d.getUTCDate() + 7);
  if (frequency === "monthly") d.setUTCMonth(d.getUTCMonth() + 1);
  if (frequency === "yearly") d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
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
