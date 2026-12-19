/** Rp 9.000.000,- — mengembalikan string kosong bila nominalnya 0/tiada. */
export const formatRupiah = (n: number) => {
  const value = Math.trunc(Number(n) || 0);
  if (value === 0) return "";
  return `Rp ${new Intl.NumberFormat("id-ID").format(value)},-`;
};

/** dd/mm/yyyy HH:mm (24 jam, Asia/Jakarta). */
export const formatDateTime = (d: string | Date) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).formatToParts(new Date(d));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}/${get("month")}/${get("year")} ${get("hour")}:${get("minute")}`;
};

export interface JakartaDateParts {
  year: number;
  /** 1–12 */
  month: number;
  day: number;
  hour: number;
  minute: number;
}

/** Waktu saat ini menurut zona Asia/Jakarta (bukan zona server). */
export function getJakartaNowParts(): JakartaDateParts {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
  };
}

export function getCurrentYearMonth(): { year: number; month: number } {
  const { year, month } = getJakartaNowParts();
  return { year, month };
}

function toDateTimeLocalValue(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${year}-${p(month)}-${p(day)}T${p(hour)}:${p(minute)}`;
}

/** Nilai untuk input datetime-local, mengikuti waktu Asia/Jakarta. */
export function getJakartaDateTimeLocal(): string {
  const { year, month, day, hour, minute } = getJakartaNowParts();
  return toDateTimeLocalValue(year, month, day, hour, minute);
}

/** Konversi timestamp ISO ke nilai datetime-local di Asia/Jakarta. */
export function toJakartaDateTimeLocal(d: string | Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).formatToParts(new Date(d));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
  return toDateTimeLocalValue(
    get("year"),
    get("month"),
    get("day"),
    get("hour"),
    get("minute"),
  );
}

/**
 * Rentang UTC untuk N bulan kalender terakhir di Asia/Jakarta.
 * WIB = UTC+7, sehingga awal bulan setempat = Date.UTC(y, m, 1, -7).
 */
export function getJakartaMonthRange(monthsBack = 0, count = 1) {
  const { year, month } = getJakartaNowParts();
  const startMonth = month - 1 - monthsBack - (count - 1);
  const endMonth = month - 1 - monthsBack + 1;
  return {
    start: new Date(Date.UTC(year, startMonth, 1, -7)),
    end: new Date(Date.UTC(year, endMonth, 1, -7)),
  };
}

/** Rentang tahun kalender berjalan di Asia/Jakarta. */
export function getJakartaYearRange(year: number) {
  return {
    start: new Date(Date.UTC(year, 0, 1, -7)),
    end: new Date(Date.UTC(year + 1, 0, 1, -7)),
  };
}
