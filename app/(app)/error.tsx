"use client";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-xl p-6 md:p-8">
      <div className="janvera-card p-6 text-center sm:p-8">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
        <h1 className="mt-2 text-lg font-semibold text-[#2a1f1f]">
          Data belum dapat ditampilkan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#7a6a6a]">
          Terjadi kendala saat memuat informasi Anda. Silakan muat ulang atau coba kembali.
        </p>
        <button
          type="button"
          onClick={reset}
          className="janvera-btn-primary mt-5"
        >
          Coba Lagi
        </button>
      </div>
    </div>
  );
}
