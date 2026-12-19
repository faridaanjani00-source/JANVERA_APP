export function friendlyAuthError(message: string): string {
  const text = message.toLowerCase();

  if (text.includes("invalid login credentials")) {
    return "Email atau password salah. Jika akun demo belum tersedia, jalankan supabase/seed.sql atau buat akun baru di halaman Daftar.";
  }
  if (text.includes("user already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk di halaman login.";
  }
  if (text.includes("password should be at least")) {
    return "Password minimal 6 karakter.";
  }
  if (text.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Buka link konfirmasi di inbox Anda, lalu masuk lagi.";
  }
  if (text.includes("rate limit") || text.includes("too many requests")) {
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  }
  if (text.includes("failed to fetch") || text.includes("network")) {
    return "Tidak dapat menghubungi Supabase. Periksa koneksi dan konfigurasi .env.local.";
  }

  return message;
}
