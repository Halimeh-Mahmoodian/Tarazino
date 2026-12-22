import { ApiError, body, handle, json } from "@/lib/api";
import { asDate, iso } from "@/lib/calendar";
import { db } from "@/lib/db";
import { backup } from "@/lib/validation";
export const dynamic = "force-dynamic";
export const GET = () =>
  handle(async () => {
    const [categories, accounts, rows, budgets, settings] =
      await db.$transaction([
        db.category.findMany(),
        db.bankAccount.findMany(),
        db.transaction.findMany(),
        db.budget.findMany(),
        db.appSettings.upsert({ where: { id: 1 }, update: {}, create: {} }),
      ]);
    return json({
      version: 1,
      categories,
      accounts,
      transactions: rows.map((r) => ({ ...r, date: iso(r.date) })),
      budgets,
      settings,
    });
  });
export const POST = (req: Request) =>
  handle(async () => {
    const d = backup.parse(await body(req, 10 * 1024 * 1024));
    const cats = new Map(d.categories.map((c) => [c.id, c.type])),
      accounts = new Set(d.accounts.map((a) => a.id));
    if (
      d.transactions.some(
        (t) =>
          cats.get(t.categoryId) !== t.type ||
          (t.accountId && !accounts.has(t.accountId)),
      ) ||
      d.budgets.some((b) => cats.get(b.categoryId) !== "EXPENSE")
    )
      throw new ApiError("اطلاعات مرتبط در فایل پشتیبان معتبر نیست.");
    await db.$transaction(
      async (tx) => {
        await tx.transaction.deleteMany();
        await tx.budget.deleteMany();
        await tx.bankAccount.deleteMany();
        await tx.category.deleteMany();
        await tx.category.createMany({ data: d.categories });
        await tx.bankAccount.createMany({ data: d.accounts });
        await tx.transaction.createMany({
          data: d.transactions.map((r) => ({
            ...r,
            date: asDate(r.date),
            createdAt: new Date(r.createdAt),
          })),
        });
        await tx.budget.createMany({ data: d.budgets });
        await tx.appSettings.upsert({
          where: { id: 1 },
          update: d.settings,
          create: d.settings,
        });
      },
      { timeout: 30000 },
    );
    return json({ ok: true });
  });
