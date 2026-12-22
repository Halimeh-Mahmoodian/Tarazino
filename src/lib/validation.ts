import { z } from "zod";
import { asDate, iso, jal } from "./calendar";
export const badInput = "اطلاعات را به طور کامل و درست تکمیل کنید.";
export const id = z.string().min(1).max(80);
export const date = z
  .string()
  .regex(/^20\d{2}-\d{2}-\d{2}$/)
  .refine((s) => {
    const d = asDate(s);
    return Number.isFinite(+d) && iso(d) === s && jal(s).jy >= 1400;
  });
export const month = z.string().regex(/^14(?:[0-6]\d|7[0-8])-(0[1-9]|1[0-2])$/);
export const type = z.enum(["EXPENSE", "INCOME"]);
export const method = z.enum(["POS", "GATEWAY", "CARD", "PAYA"]);
export const amount = z.number().int().min(1).max(2147483647);
export const entry = z.object({
  title: z.string().trim().max(100).default(""),
  description: z.string().trim().max(1000).default(""),
  type,
  amount,
  date,
  categoryId: id,
  accountId: id.nullable().default(null),
  method: method.nullable().default(null),
});
export const budget = z.object({ categoryId: id, month, limit: amount });
export const settings = z.object({
  currency: z.enum(["TOMAN", "RIAL"]),
  theme: z.enum(["LIGHT", "DARK"]),
  accent: z.enum(["green", "teal", "blue", "violet"]),
  language: z.literal("fa"),
});
const bound = z.coerce.number().int().min(0).max(2147483647);
export const query = z
  .object({
    month: month.optional(),
    from: date.optional(),
    to: date.optional(),
    min: bound.optional(),
    max: bound.optional(),
    type: type.optional(),
    accountId: id.optional(),
    method: method.optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
  })
  .refine(
    (x) =>
      (!x.from || !x.to || x.from <= x.to) &&
      (x.min === undefined || x.max === undefined || x.min <= x.max),
  );
export const backup = z.object({
  version: z.literal(1),
  categories: z
    .array(
      z.object({
        id,
        name: z.string().trim().min(1).max(100),
        icon: z.string().max(30),
        color: z.string().regex(/^#[a-f\d]{6}$/i),
        type,
        bucket: z.enum(["essential", "wants", "income"]),
      }),
    )
    .max(200),
  accounts: z
    .array(z.object({ id, name: z.string().trim().min(1).max(100) }))
    .max(200),
  transactions: z
    .array(entry.extend({ id, createdAt: z.string().datetime() }))
    .max(15000),
  budgets: z.array(budget.extend({ id })).max(5000),
  settings,
});
