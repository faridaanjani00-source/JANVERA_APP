import { cookies } from "next/headers";
import { DEMO_STATE_COOKIE } from "@/lib/demo";
import type {
  AccountBalance,
  TransactionWithRelations,
} from "@/lib/queries";
import {
  addFrequency,
  monthStartIso,
  todayIsoJakarta,
  type BudgetRow,
  type Bill,
  type SavingsGoal,
  type SavingsGoalEntry,
  type RecurringTransaction,
  type Profile,
} from "@/lib/janvera";
import { DEMO_FULL_NAME, DEMO_USER_ID } from "@/lib/demo";

const seededAt = new Date().toISOString();
const currentMonth = monthStartIso();
const today = todayIsoJakarta();
const dayOfMonth = (day: number) => `${currentMonth.slice(0, 7)}-${String(day).padStart(2, "0")}`;

export interface DemoState {
  customTransactions: TransactionWithRelations[];
  customAccounts: AccountBalance[];
  deletedTransactionIds: string[];
  deletedAccountIds: string[];
  profile: Profile;
  customCategories: Array<import("@/lib/queries").Category>;
  budgets: BudgetRow[];
  goals: SavingsGoal[];
  goalEntries: SavingsGoalEntry[];
  bills: Bill[];
  recurring: RecurringTransaction[];
}

export const emptyDemoState: DemoState = {
  customTransactions: [],
  customAccounts: [],
  deletedTransactionIds: [],
  deletedAccountIds: [],
  profile: {
    id: DEMO_USER_ID,
    full_name: DEMO_FULL_NAME,
    avatar_id: "coin",
    avatar_url: null,
    tagline: "Keuangan Terarah, Hidup Lebih Bermakna.",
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
  },
  customCategories: [],
  budgets: [
    { id: "ffffffff-0000-0000-0000-000000000001", user_id: DEMO_USER_ID, month: currentMonth, category_id: "bbbbbbbb-0000-0000-0000-000000000001", amount: 3_000_000, created_at: seededAt, updated_at: seededAt },
    { id: "ffffffff-0000-0000-0000-000000000002", user_id: DEMO_USER_ID, month: currentMonth, category_id: "bbbbbbbb-0000-0000-0000-000000000002", amount: 1_000_000, created_at: seededAt, updated_at: seededAt },
    { id: "ffffffff-0000-0000-0000-000000000003", user_id: DEMO_USER_ID, month: currentMonth, category_id: "bbbbbbbb-0000-0000-0000-000000000008", amount: 4_000_000, created_at: seededAt, updated_at: seededAt },
  ],
  goals: [
    { id: "dddddddd-0000-0000-0000-000000000001", user_id: DEMO_USER_ID, name: "Liburan ke Jepang", target_amount: 30_000_000, target_date: dayOfMonth(28), note: "Target dana perjalanan", is_completed: false, created_at: seededAt, updated_at: seededAt },
  ],
  goalEntries: [
    { id: "dddddddd-0000-0000-0001-000000000001", user_id: DEMO_USER_ID, goal_id: "dddddddd-0000-0000-0000-000000000001", entry_type: "deposit", amount: 2_500_000, note: "Setoran awal", entry_at: seededAt, created_at: seededAt },
  ],
  bills: [
    { id: "99999999-0000-0000-0000-000000000001", user_id: DEMO_USER_ID, name: "Internet", amount: 350_000, due_date: dayOfMonth(15), repeat_monthly: true, reminder_days: 3, is_paid: false, paid_at: null, notes: "Langganan bulanan", created_at: seededAt, updated_at: seededAt },
    { id: "99999999-0000-0000-0000-000000000002", user_id: DEMO_USER_ID, name: "Asuransi", amount: 750_000, due_date: dayOfMonth(20), repeat_monthly: true, reminder_days: 5, is_paid: false, paid_at: null, notes: "Premi bulanan", created_at: seededAt, updated_at: seededAt },
  ],
  recurring: [
    { id: "77777777-0000-0000-0000-000000000001", user_id: DEMO_USER_ID, type: "expense", amount: 3_200_000, account_id: "aaaaaaaa-0000-0000-0000-000000000002", category_id: "bbbbbbbb-0000-0000-0000-000000000008", note: "Sewa rumah otomatis", frequency: "monthly", start_date: today, next_run_date: addFrequency(today, "monthly"), last_run_date: null, is_active: true, created_at: seededAt, updated_at: seededAt },
  ],
};

function normalizeDemoState(state: Partial<DemoState>): DemoState {
  return {
    customTransactions: Array.isArray(state.customTransactions)
      ? state.customTransactions.filter((t) => Number(t?.amount) > 0)
      : [],
    customAccounts: Array.isArray(state.customAccounts) ? state.customAccounts : [],
    deletedTransactionIds: Array.isArray(state.deletedTransactionIds) ? state.deletedTransactionIds : [],
    deletedAccountIds: Array.isArray(state.deletedAccountIds) ? state.deletedAccountIds : [],
    profile: state.profile && typeof state.profile === "object"
      ? { ...emptyDemoState.profile, ...state.profile, id: DEMO_USER_ID }
      : emptyDemoState.profile,
    customCategories: Array.isArray(state.customCategories) ? state.customCategories : [],
    budgets: Array.isArray(state.budgets) ? state.budgets : [],
    goals: Array.isArray(state.goals) ? state.goals : [],
    goalEntries: Array.isArray(state.goalEntries) ? state.goalEntries : [],
    bills: Array.isArray(state.bills) ? state.bills : [],
    recurring: Array.isArray(state.recurring) ? state.recurring : [],
  };
}

export async function readDemoState(): Promise<DemoState> {
  const store = await cookies();
  const raw = store.get(DEMO_STATE_COOKIE)?.value;
  if (!raw) return emptyDemoState;
  try {
    return normalizeDemoState(JSON.parse(raw) as Partial<DemoState>);
  } catch {
    return emptyDemoState;
  }
}

export async function writeDemoState(state: DemoState): Promise<void> {
  const store = await cookies();
  const normalized = normalizeDemoState(state);
  // Hindari cookie terlalu besar (avatar data URL bisa besar)
  if (normalized.profile.avatar_url && normalized.profile.avatar_url.length > 2000) {
    normalized.profile = { ...normalized.profile, avatar_url: null };
  }
  store.set(DEMO_STATE_COOKIE, JSON.stringify(normalized), {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
}

