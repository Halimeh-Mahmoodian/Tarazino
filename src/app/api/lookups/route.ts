import { handle, json } from "@/lib/api";
import { db } from "@/lib/db";
import { monthOf, today } from "@/lib/calendar";
export const dynamic = "force-dynamic";
export const GET = () =>
  handle(async () => {
    const [categories, accounts, dates, budgets] = await db.$transaction([
      db.category.findMany(),
      db.bankAccount.findMany(),
      db.transaction.findMany({ distinct: ["date"], select: { date: true } }),
      db.budget.findMany({ distinct: ["month"], select: { month: true } }),
    ]);
    return json({
      categories,
      accounts,
      months: [
        ...new Set([
          monthOf(today()),
          ...dates.map((d) => monthOf(d.date.toISOString())),
          ...budgets.map((b) => b.month),
        ]),
      ]
        .sort()
        .reverse(),
    });
  });
