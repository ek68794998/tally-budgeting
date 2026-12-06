import z from "zod";
import { happinessLevelSchema } from "./happinessLevel";
import { transactionDirectionSchema } from "./transactionDirection";

export const transactionSchema = z.object({
  accountId: z.number().optional(),
  amountCents: z.int().nonnegative(),
  categoryId: z.number(),
  date: z.iso.datetime({ offset: true }),
  happiness: happinessLevelSchema,
  id: z.int(),
  isOneTime: z.boolean().default(false),
  merchant: z.string().min(1).max(100),
  notes: z.string(),
  subcategoryId: z.number(),
  type: transactionDirectionSchema,
});

export type Transaction = z.infer<typeof transactionSchema>;

const transactionFieldsBaseSchema = transactionSchema.omit({ id: true }).shape;

export const transactionFieldsSchema = z.strictObject({
  ...transactionFieldsBaseSchema,
  merchant: transactionFieldsBaseSchema.merchant.trim(),
  notes: transactionFieldsBaseSchema.notes.trim(),
});

export type TransactionFields = z.infer<typeof transactionFieldsSchema>;
