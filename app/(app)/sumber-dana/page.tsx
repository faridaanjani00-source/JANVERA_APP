import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAccountsWithBalance } from "@/lib/queries";
import { AccountManager } from "@/components/AccountManager";

interface PageProps {
  searchParams: Promise<{ onboarding?: string }>;
}

export default async function SumberDanaPage({ searchParams }: PageProps) {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  const accounts = await getAccountsWithBalance(user.id);
  const { onboarding } = await searchParams;

  return (
    <div className="mx-auto w-full max-w-3xl p-4 pb-24 md:p-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">Sumber Dana</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Dompet tunai dan rekening bank Anda.
        </p>
      </header>

      <AccountManager accounts={accounts} onboarding={onboarding === "1"} />
    </div>
  );
}
