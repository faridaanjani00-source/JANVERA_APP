"use client";

import { useState } from "react";
import type { BudgetRow } from "@/lib/janvera";
import type { AccountBalance, Category, TransactionWithRelations } from "@/lib/queries";
import { TransactionForm } from "@/components/TransactionForm";
import { TransactionList } from "@/components/TransactionList";
import { ExpenseInsights } from "@/components/ExpenseInsights";

type ExpensePageClientProps = {
  accounts: AccountBalance[];
  categories: Category[];
  transactions: TransactionWithRelations[];
  budgets: BudgetRow[];
};

export function ExpensePageClient({
  accounts,
  categories,
  transactions,
  budgets,
}: ExpensePageClientProps) {
  const [editing, setEditing] = useState<TransactionWithRelations | null>(null);

  return (
    <>
      <ExpenseInsights transactions={transactions} categories={categories} budgets={budgets} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          {editing ? (
            <TransactionForm
              key={`edit-${editing.id}`}
              type="expense"
              accounts={accounts}
              categories={categories}
              transaction={editing}
              onDone={() => setEditing(null)}
            />
          ) : (
            <TransactionForm key="create" type="expense" accounts={accounts} categories={categories} />
          )}
        </div>
        <div>
          <h2 className="mb-3 text-lg font-semibold text-[#2a1f1f]">Riwayat Pengeluaran</h2>
          <TransactionList
            transactions={transactions}
            accounts={accounts}
            categories={categories}
            type="expense"
            onEdit={setEditing}
          />
        </div>
      </div>
    </>
  );
}
