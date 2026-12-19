import { getJakartaMonthRange, getJakartaNowParts } from "@/lib/format";
import { DEMO_USER_ID } from "@/lib/demo";
import { readDemoState } from "@/lib/demo-state";
import type {
  AccountAllocation,
  AccountBalance,
  AccountType,
  CashFlowRow,
  Category,
  ExpenseDistributionRow,
  FinancialSettings,
  TransactionWithRelations,
} from "@/lib/queries";

const ACCOUNT_SEED: Array<{
  id: string;
  name: string;
  type: AccountType;
  bank_name: string | null;
  account_number: string | null;
  allocation: AccountAllocation;
  initial_balance: number;
}> = [
  {
    id: "aaaaaaaa-0000-0000-0000-000000000001",
    name: "Dompet",
    type: "wallet",
    bank_name: null,
    account_number: null,
    allocation: "general",
    initial_balance: 0,
  },
  {
    id: "aaaaaaaa-0000-0000-0000-000000000002",
    name: "BCA Utama",
    type: "bank",
    bank_name: "BCA",
    account_number: "1234567890",
    allocation: "general",
    initial_balance: 0,
  },
  {
    id: "aaaaaaaa-0000-0000-0000-000000000003",
    name: "BRI Dana Darurat",
    type: "bank",
    bank_name: "BRI",
    account_number: "0987654321",
    allocation: "emergency",
    initial_balance: 0,
  },
  {
    id: "aaaaaaaa-0000-0000-0000-000000000004",
    name: "Tabungan Mandiri",
    type: "bank",
    bank_name: "Mandiri",
    account_number: "1122334455",
    allocation: "savings",
    initial_balance: 0,
  },
  {
    id: "aaaaaaaa-0000-0000-0000-000000000005",
    name: "Reksa Dana",
    type: "bank",
    bank_name: null,
    account_number: null,
    allocation: "investment",
    initial_balance: 0,
  },
];

const CATEGORY_SEED: Category[] = [
  { id: "bbbbbbbb-0000-0000-0000-000000000001", user_id: null, name: "Makan & Minum", type: "expense", sort_order: 1, icon: "🍜" },
  { id: "bbbbbbbb-0000-0000-0000-000000000002", user_id: null, name: "Transportasi", type: "expense", sort_order: 2, icon: "🚌" },
  { id: "bbbbbbbb-0000-0000-0000-000000000003", user_id: null, name: "Belanja", type: "expense", sort_order: 3, icon: "🛍️" },
  { id: "bbbbbbbb-0000-0000-0000-000000000004", user_id: null, name: "Tagihan & Utilitas", type: "expense", sort_order: 4, icon: "🧾" },
  { id: "bbbbbbbb-0000-0000-0000-000000000005", user_id: null, name: "Kesehatan", type: "expense", sort_order: 5, icon: "💊" },
  { id: "bbbbbbbb-0000-0000-0000-000000000006", user_id: null, name: "Pendidikan", type: "expense", sort_order: 6, icon: "📚" },
  { id: "bbbbbbbb-0000-0000-0000-000000000007", user_id: null, name: "Hiburan", type: "expense", sort_order: 7, icon: "🎬" },
  { id: "bbbbbbbb-0000-0000-0000-000000000008", user_id: null, name: "Perumahan", type: "expense", sort_order: 8, icon: "🏠" },
  { id: "bbbbbbbb-0000-0000-0000-000000000009", user_id: null, name: "Keluarga", type: "expense", sort_order: 9, icon: "👨‍👩‍👧" },
  { id: "bbbbbbbb-0000-0000-0000-000000000010", user_id: null, name: "Olahraga", type: "expense", sort_order: 10, icon: "🏃" },
  { id: "bbbbbbbb-0000-0000-0000-000000000011", user_id: null, name: "Lain-lain", type: "expense", sort_order: 11, icon: "✨" },
  { id: "bbbbbbbb-0000-0000-0000-000000000012", user_id: null, name: "Gaji", type: "income", sort_order: 1, icon: "💼" },
  { id: "bbbbbbbb-0000-0000-0000-000000000013", user_id: null, name: "Penghasilan Tambahan", type: "income", sort_order: 2, icon: "💡" },
  { id: "bbbbbbbb-0000-0000-0000-000000000014", user_id: null, name: "Lain-lain", type: "income", sort_order: 3, icon: "✨" },
];

// Riwayat demo (pemasukan dan pengeluaran) sengaja dikosongkan sesuai permintaan.
// Transaksi baru tetap bisa dibuat lewat form "Catat Pemasukan" / "Catat Pengeluaran".

function monthDate(monthsBack: number, day: number, hour = 0, minute = 0): string {
  const { year, month } = getJakartaNowParts();
  const date = new Date(Date.UTC(year, month - 1 - monthsBack, 1, -7 + hour, minute));
  date.setUTCDate(date.getUTCDate() + day - 1);
  return date.toISOString();
}

const CUSTOM_CATEGORY_SEED: Category[] = [
  { id: "cccccccc-0000-0000-0000-000000000001", user_id: DEMO_USER_ID, name: "Kopi", type: "expense", sort_order: 101, icon: "☕" },
  { id: "cccccccc-0000-0000-0000-000000000002", user_id: DEMO_USER_ID, name: "Pet", type: "expense", sort_order: 102, icon: "🐾" },
  { id: "cccccccc-0000-0000-0000-000000000003", user_id: DEMO_USER_ID, name: "Freelance", type: "income", sort_order: 101, icon: "💻" },
];

function buildBaseTransactions(): TransactionWithRelations[] {
  const accounts = ACCOUNT_SEED;
  const categories = [...CATEGORY_SEED, ...CUSTOM_CATEGORY_SEED];
  const rows: Array<{
    type: "income" | "expense";
    amount: number;
    accountIndex: number;
    categoryId: string;
    date: string;
    title: string;
    method: string;
    note: string;
  }> = [
    { type: "income", amount: 14_500_000, accountIndex: 1, categoryId: CATEGORY_SEED[11].id, date: monthDate(0, 1, 9, 0), title: "Gaji bulanan", method: "Transfer Bank", note: "Gaji utama" },
    { type: "income", amount: 2_750_000, accountIndex: 1, categoryId: CUSTOM_CATEGORY_SEED[2].id, date: monthDate(0, 9, 14, 30), title: "Proyek desain", method: "Transfer Bank", note: "Pembayaran freelancer" },
    { type: "expense", amount: 3_200_000, accountIndex: 1, categoryId: CATEGORY_SEED[7].id, date: monthDate(0, 2, 8, 0), title: "Sewa rumah", method: "Transfer Bank", note: "Sewa bulanan" },
    { type: "expense", amount: 1_250_000, accountIndex: 0, categoryId: CATEGORY_SEED[0].id, date: monthDate(0, 3, 17, 30), title: "Belanja mingguan", method: "Tunai", note: "Pasar tradisional" },
    { type: "expense", amount: 450_000, accountIndex: 0, categoryId: CATEGORY_SEED[1].id, date: monthDate(0, 4, 8, 15), title: "Bensin", method: "Tunai", note: "Transportasi harian" },
    { type: "expense", amount: 275_000, accountIndex: 0, categoryId: CUSTOM_CATEGORY_SEED[0].id, date: monthDate(0, 5, 15, 45), title: "Kopi sore", method: "E-Wallet", note: "Kopi susu" },
    { type: "expense", amount: 680_000, accountIndex: 1, categoryId: CATEGORY_SEED[3].id, date: monthDate(0, 6, 10, 0), title: "Listrik & air", method: "Transfer Bank", note: "Tagihan rumah" },
    { type: "expense", amount: 350_000, accountIndex: 1, categoryId: CATEGORY_SEED[3].id, date: monthDate(0, 7, 11, 0), title: "Internet", method: "Transfer Bank", note: "Langganan bulanan" },
  ];

  return rows.map((row, index) => {
    const account = accounts[row.accountIndex];
    const category = categories.find((c) => c.id === row.categoryId)!;
    return {
      id: `eeeeeeee-0000-0000-0000-${String(index + 1).padStart(12, "0")}`,
      user_id: DEMO_USER_ID,
      type: row.type,
      amount: row.amount,
      account_id: account.id,
      category_id: category.id,
      transaction_at: row.date,
      title: row.title,
      payment_method: row.method,
      receipt_url: null,
      receipt_name: null,
      note: row.note,
      created_at: row.date,
      updated_at: row.date,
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
  });
}

const BASE_TRANSACTIONS = buildBaseTransactions();

export async function getDemoTransactions(): Promise<TransactionWithRelations[]> {
  const state = await readDemoState();
  const map = new Map<string, TransactionWithRelations>();
  for (const t of BASE_TRANSACTIONS) map.set(t.id, t);
  for (const t of state.customTransactions) map.set(t.id, t);
  for (const id of state.deletedTransactionIds) map.delete(id);
  return [...map.values()].sort(
    (a, b) => new Date(b.transaction_at).getTime() - new Date(a.transaction_at).getTime(),
  );
}

function balanceFor(accountId: string, initialBalance: number, transactions: TransactionWithRelations[]) {
  const delta = transactions
    .filter((t) => t.account_id === accountId)
    .reduce((sum, t) => sum + (t.type === "income" ? t.amount : -t.amount), 0);
  return initialBalance + delta;
}

export async function getDemoAccounts(): Promise<AccountBalance[]> {
  const state = await readDemoState();
  const transactions = await getDemoTransactions();
  const map = new Map<string, AccountBalance>();

  for (const a of ACCOUNT_SEED) {
    map.set(a.id, {
      ...a,
      user_id: DEMO_USER_ID,
      is_active: true,
      created_at: monthDate(11, 1),
      updated_at: monthDate(11, 1),
      balance: balanceFor(a.id, a.initial_balance, transactions),
    });
  }

  for (const a of state.customAccounts) {
    map.set(a.id, {
      ...a,
      balance: balanceFor(a.id, a.initial_balance, transactions),
    });
  }

  for (const id of state.deletedAccountIds) map.delete(id);
  return [...map.values()].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );
}

export async function getDemoCategories(): Promise<Category[]> {
  const state = await readDemoState();
  return [...CATEGORY_SEED, ...CUSTOM_CATEGORY_SEED, ...state.customCategories];
}

export function getDemoSettings(userId: string): FinancialSettings {
  return {
    user_id: userId,
    emergency_min_months: 3,
    emergency_max_months: 6,
    savings_multiplier: 24,
    income_basis_months: 3,
  };
}

function jakartaYearMonth(iso: string): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Asia/Jakarta",
  }).formatToParts(new Date(iso));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
  return { year: get("year"), month: get("month") };
}

export async function getDemoCashFlow(year: number): Promise<CashFlowRow[]> {
  const transactions = await getDemoTransactions();
  const rows: CashFlowRow[] = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    income: 0,
    expense: 0,
  }));

  for (const t of transactions) {
    const parts = jakartaYearMonth(t.transaction_at);
    if (parts.year !== year) continue;
    const row = rows[parts.month - 1];
    if (!row) continue;
    if (t.type === "income") row.income += t.amount;
    else row.expense += t.amount;
  }

  return rows;
}

export async function getDemoExpenseDistribution(
  start: string,
  end: string,
): Promise<ExpenseDistributionRow[]> {
  const transactions = await getDemoTransactions();
  const from = new Date(start).getTime();
  const to = new Date(end).getTime();
  const totals = new Map<string, number>();

  for (const t of transactions) {
    const time = new Date(t.transaction_at).getTime();
    if (t.type !== "expense" || time < from || time >= to) continue;
    const name = t.categories?.name ?? "Lain-lain";
    totals.set(name, (totals.get(name) ?? 0) + t.amount);
  }

  const grandTotal = [...totals.values()].reduce((sum, value) => sum + value, 0);
  return [...totals.entries()]
    .map(([category, total]) => ({
      category,
      total,
      percentage: grandTotal ? Math.round((total / grandTotal) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export async function getDemoReferenceIncome(months: number): Promise<number> {
  const transactions = await getDemoTransactions();
  const { start, end } = getJakartaMonthRange(0, Math.max(1, months));
  const income = transactions
    .filter((t) => {
      const time = new Date(t.transaction_at).getTime();
      return (
        t.type === "income" && time >= start.getTime() && time < end.getTime()
      );
    })
    .reduce((sum, t) => sum + t.amount, 0);
  return months > 0 ? income / months : 0;
}
