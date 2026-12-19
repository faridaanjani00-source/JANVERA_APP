"use client";

import { useState } from "react";
import type {
  AccountBalance,
  Category,
  TransactionType,
  TransactionWithRelations,
} from "@/lib/queries";
import { TransactionForm } from "@/components/TransactionForm";
import { TransactionList } from "@/components/TransactionList";

interface TransactionPageClientProps {
  type: TransactionType;
  accounts: AccountBalance[];
  categories: Category[];
  transactions: TransactionWithRelations[];
}

export function TransactionPageClient({
  type,
  accounts,
  categories,
  transactions,
}: TransactionPageClientProps) {
  const [editing, setEditing] = useState<TransactionWithRelations | null>(null);

  return (
    <>
      {editing ? (
        <TransactionForm
          key={`edit-${editing.id}`}
          type={editing.type}
          accounts={accounts}
          categories={categories}
          transaction={editing}
          onDone={() => setEditing(null)}
        />
      ) : (
        <TransactionForm
          key={`create-${type}`}
          type={type}
          accounts={accounts}
          categories={categories}
        />
      )}

      <div className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-[#2a1f1f]">
          {type === "expense" ? "Riwayat Pengeluaran" : "Riwayat Pemasukan"}
        </h2>
        <TransactionList
          transactions={transactions}
          accounts={accounts}
          categories={categories}
          type={type}
          onEdit={setEditing}
        />
      </div>
    </>
  );
}

