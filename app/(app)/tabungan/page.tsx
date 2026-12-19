import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSavingsGoals, getGoalEntries } from "@/lib/queries-janvera";
import { GoalManager } from "@/components/GoalManager";

export default async function TabunganPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [goals, entries] = await Promise.all([getSavingsGoals(user.id), getGoalEntries(user.id)]);
  return (
    <div className="mx-auto w-full max-w-4xl p-4 md:p-8">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
        <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Target Tabungan</h1>
        <p className="mt-1 text-sm text-[#7a6a6a]">Wujudkan tujuan finansial dengan rencana tabungan yang terukur.</p>
      </header>
      <GoalManager goals={goals} entries={entries} />
    </div>
  );
}
