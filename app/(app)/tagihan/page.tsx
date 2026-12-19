import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getBills } from "@/lib/queries-janvera";
import { BillManager } from "@/components/BillManager";

export default async function TagihanPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const bills = await getBills(user.id);
  return (
    <div className="mx-auto w-full max-w-4xl p-4 md:p-8">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
        <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Tagihan & Pengingat</h1>
        <p className="mt-1 text-sm text-[#7a6a6a]">Catat tagihan rutin dan jangan lewatkan jatuh tempo.</p>
      </header>
      <BillManager bills={bills} />
    </div>
  );
}
