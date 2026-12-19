import { z } from "zod";

export const accountSchema = z.object({
  name: z.string().min(1).max(60),
  type: z.enum(["wallet", "bank"]),
  bank_name: z.string().max(60).nullable().optional(),
  account_number: z.string().max(30).nullable().optional(),
  allocation: z.enum(["general", "emergency", "savings", "investment"]),
  initial_balance: z.number().int().min(0),
});
