"use client";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-2xl p-8">
      <div className="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-red-700">
          Data belum bisa ditampilkan
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Periksa koneksi Supabase dan pastikan tabel dari PRD sudah dibuat
          (jalankan schema.sql lalu seed.sql di SQL Editor).
        </p>
        <pre className="mt-4 overflow-auto rounded-lg bg-zinc-100 p-3 text-xs text-zinc-700">
          {error.message}
        </pre>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700"
        >
          Coba lagi
        </button>
      </div>
    </div>
  );
}
