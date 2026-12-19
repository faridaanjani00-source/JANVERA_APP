import { z } from "zod";

export const PAYMENT_METHODS = [
  "Tunai",
  "Transfer Bank",
  "Kartu Debit",
  "Kartu Kredit",
  "E-Wallet",
  "Lainnya",
] as const;

export const createTransactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  // Nominal wajib diisi dan harus lebih dari 0 agar tampil di riwayat & ringkasan.
  amount: z
    .string()
    .trim()
    .min(1, "Nominal wajib diisi")
    .regex(/^\d+$/, "Nominal hanya boleh berupa angka")
    .refine((v) => Number(v) > 0, "Nominal harus lebih dari 0")
    .refine((v) => Number.isSafeInteger(Number(v)), "Nominal terlalu besar"),
  account_id: z.string().min(1, "Sumber dana wajib dipilih"),
  category_id: z.string().min(1, "Kategori wajib dipilih"),
  transaction_at: z.string().min(1, "Tanggal & jam wajib diisi"),
  title: z.string().trim().max(120).optional(),
  payment_method: z.string().max(40).optional(),
  note: z.string().max(300).optional(),
  receipt_url: z.string().max(280_000).nullable().optional(),
  receipt_name: z.string().max(160).nullable().optional(),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
