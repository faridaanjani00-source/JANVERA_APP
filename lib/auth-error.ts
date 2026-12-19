export function isEmailNotConfirmedError(message: string): boolean {
  const text = message.toLowerCase();
  return text.includes("email not confirmed") || text.includes("not confirmed");
}

export function isEmailSendFailureError(message: string): boolean {
  const text = message.toLowerCase();
  return (
    text.includes("error sending confirmation email") ||
    text.includes("error sending recovery email") ||
    text.includes("error sending email") ||
    text.includes("smtp") ||
    text.includes("mailer") ||
    text.includes("mail server")
  );
}

export function friendlyAuthError(message: string): string {
  const text = message.toLowerCase();

  if (text.includes("invalid login credentials")) {
    return "Email atau kata sandi yang Anda masukkan tidak sesuai. Silakan periksa kembali.";
  }
  if (
    text.includes("provider is not enabled") ||
    text.includes("unsupported provider") ||
    (text.includes("google") && (text.includes("not enabled") || text.includes("disabled")))
  ) {
    return "Login Google belum diaktifkan di Supabase. Aktifkan Google Provider dan masukkan Client ID/Secret di Authentication > Providers.";
  }
  if (text.includes("oauth") && text.includes("redirect")) {
    return "Alamat redirect Google belum diizinkan. Tambahkan URL aplikasi dan /auth/callback di Supabase Authentication > URL Configuration.";
  }
  if (
    text.includes("user already registered") ||
    text.includes("already been registered") ||
    text.includes("email address is already")
  ) {
    return "Email ini sudah terdaftar. Silakan masuk di halaman login atau gunakan fitur lupa kata sandi.";
  }
  if (text.includes("password should be at least")) {
    return "Kata sandi minimal 6 karakter.";
  }
  if (text.includes("same password") || text.includes("different from the old password")) {
    return "Kata sandi baru harus berbeda dari kata sandi lama.";
  }
  if (isEmailNotConfirmedError(text)) {
    return "Email Anda belum diverifikasi. Silakan periksa kotak masuk atau folder Spam, lalu klik tautan verifikasi atau kirim ulang email verifikasi.";
  }
  if (isEmailSendFailureError(text)) {
    return "Email verifikasi belum berhasil dikirim oleh server email. Silakan coba kirim ulang beberapa saat lagi atau pastikan alamat email sudah benar.";
  }
  if (
    text.includes("over_email_send_rate_limit") ||
    text.includes("email rate limit") ||
    text.includes("rate limit") ||
    text.includes("too many requests") ||
    text.includes("security purposes")
  ) {
    return "Batas pengiriman email sementara telah tercapai. Tunggu beberapa saat sebelum mencoba kirim ulang.";
  }
  if (text.includes("redirect") && text.includes("not allowed")) {
    return "Tautan verifikasi belum dapat diproses karena konfigurasi alamat tujuan belum terdaftar.";
  }
  if (text.includes("email address") && text.includes("invalid")) {
    return "Format alamat email tidak valid.";
  }
  if (text.includes("failed to fetch") || text.includes("network")) {
    return "Tidak dapat terhubung ke layanan. Periksa koneksi internet Anda lalu coba lagi.";
  }
  if (text.includes("session")) {
    return "Sesi Anda telah berakhir. Silakan masuk kembali.";
  }
  if (text.includes("expired")) {
    return "Tautan verifikasi sudah kedaluwarsa. Silakan minta tautan verifikasi baru.";
  }

  return "Terjadi kendala saat memproses permintaan. Silakan coba beberapa saat lagi.";
}
