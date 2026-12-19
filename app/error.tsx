"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fbf7f6] p-4">
      <div className="janvera-card w-full max-w-md p-8 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
        <h1 className="mt-2 text-xl font-bold text-[#2a1f1f]">Terjadi Kendala</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#7a6a6a]">
          Maaf, halaman belum dapat dimuat saat ini. Silakan coba kembali beberapa saat lagi.
        </p>
        <button
          type="button"
          onClick={reset}
          className="janvera-btn-primary mt-6 w-full"
        >
          Coba Lagi
        </button>
      </div>
    </main>
  );
}
