"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-zinc-900">Terjadi kesalahan</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Aplikasi belum dapat mengambil data. Pastikan schema.sql dan seed.sql
          sudah dijalankan di Supabase SQL Editor, lalu coba lagi.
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
    </main>
  );
}
