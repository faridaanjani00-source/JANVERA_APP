import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getAccountsWithBalance, getCategories, getTransactions } from "@/lib/queries";
import { getBills, getBudgets, getGoalEntries, getProfile, getRecurring, getSavingsGoals } from "@/lib/queries-janvera";
import { APP_VERSION } from "@/lib/i18n";

function csvCell(value: unknown): string {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") ?? "json";

  const [profile, accounts, categories, transactions, budgets, goals, goalEntries, bills, recurring] =
    await Promise.all([
      getProfile(user.id, user.email),
      getAccountsWithBalance(user.id),
      getCategories(user.id),
      getTransactions(user.id, { limit: 10000 }),
      getBudgets(user.id),
      getSavingsGoals(user.id),
      getGoalEntries(user.id),
      getBills(user.id),
      getRecurring(user.id),
    ]);

  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === "csv") {
    const header = [
      "Tanggal",
      "Tipe",
      "Nominal",
      "Sumber Dana",
      "Kategori",
      "Judul",
      "Metode Bayar",
      "Catatan",
    ].join(",");

    const rows = transactions.map((t) =>
      [
        t.transaction_at,
        t.type === "income" ? "Pemasukan" : "Pengeluaran",
        t.amount,
        t.accounts?.name ?? "",
        t.categories?.name ?? "",
        t.title ?? "",
        t.payment_method ?? "",
        t.note ?? "",
      ]
        .map(csvCell)
        .join(","),
    );

    const csv = `\uFEFF${header}\n${rows.join("\n")}`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="janvera-transaksi-${dateStamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (format === "profile") {
    const payload = {
      app: "JANVÉRA",
      version: APP_VERSION,
      exported_at: new Date().toISOString(),
      account: {
        id: user.id,
        email: user.email,
        account_type: user.isDemo ? "demo" : "regular",
        status: user.status,
        joined_at: user.createdAt,
        last_sign_in_at: user.lastSignInAt,
      },
      profile: {
        full_name: profile.full_name,
        phone: profile.phone,
        birth_date: profile.birth_date,
        gender: profile.gender,
        avatar_id: profile.avatar_id,
        tagline: profile.tagline,
        theme: profile.theme,
        accent: profile.accent,
        language: profile.language,
        notifications: {
          app: profile.notif_app,
          bills: profile.notif_bills,
          budget: profile.notif_budget,
          recurring: profile.notif_recurring,
        },
      },
      summary: {
        accounts_count: accounts.length,
        transactions_count: transactions.length,
        budgets_count: budgets.length,
        savings_goals_count: goals.length,
        bills_count: bills.length,
        recurring_count: recurring.length,
      },
      accounts,
      categories,
      transactions,
      budgets,
      savings_goals: goals,
      savings_goal_entries: goalEntries,
      bills,
      recurring_transactions: recurring,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="janvera-data-pengguna-${dateStamp}.json"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const financialPayload = {
    app: "JANVÉRA",
    version: APP_VERSION,
    exported_at: new Date().toISOString(),
    accounts,
    categories,
    transactions,
    budgets,
    savings_goals: goals,
    savings_goal_entries: goalEntries,
    bills,
    recurring_transactions: recurring,
  };

  return new NextResponse(JSON.stringify(financialPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="janvera-keuangan-${dateStamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
