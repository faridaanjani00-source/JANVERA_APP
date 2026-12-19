import Image from "next/image";

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,#f3e3e1_0%,#fbf7f6_55%,#fbf7f6_100%)] px-6 text-center">
      <div className="rounded-[2rem] bg-white/70 p-4 shadow-[0_18px_50px_-25px_rgba(111,29,42,0.45)] ring-1 ring-[#eadfdd]">
        <Image
          src="/janvera/logo.png"
          alt="Logo JANVÉRA"
          width={112}
          height={112}
          priority
          className="animate-pulse rounded-2xl"
        />
      </div>
      <p className="mt-6 text-xl font-semibold tracking-[0.2em] text-[#6f1d2a]">JANVÉRA</p>
      <p className="mt-1 text-xs tracking-[0.16em] text-[#8a7a7a]">
        PERSONAL FINANCE MANAGER
      </p>
      <p className="mt-4 text-sm text-[#7a6a6a]">Keuangan Terarah, Hidup Lebih Bermakna.</p>
      <div className="mt-6 h-1 w-40 overflow-hidden rounded-full bg-[#eadfdd]">
        <div className="h-full w-1/2 animate-[janvera-load_1.2s_ease-in-out_infinite] rounded-full bg-[#8f2436]" />
      </div>
    </div>
  );
}
