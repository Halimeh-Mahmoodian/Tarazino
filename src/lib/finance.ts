import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "./db";
import { ApiError } from "./api";
import {
  asDate,
  dayLabel,
  iso,
  monthLabel,
  monthOf,
  monthStart,
  shiftDay,
  shiftMonth,
  today,
} from "./calendar";
import { entry, budget } from "./validation";
export const include = { category: true, account: true } as const;
export async function entryData(
  tx: Prisma.TransactionClient,
  d: z.infer<typeof entry>,
) {
  const [cat, acct] = await Promise.all([
    tx.category.findUnique({ where: { id: d.categoryId } }),
    d.accountId
      ? tx.bankAccount.findUnique({ where: { id: d.accountId } })
      : null,
  ]);
  if (!cat || cat.type !== d.type || (d.accountId && !acct))
    throw new ApiError("دسته‌بندی یا حساب بانکی معتبر نیست.");
  return { ...d, date: asDate(d.date), title: d.title || cat.name };
}
export async function budgetData(
  tx: Prisma.TransactionClient,
  d: z.infer<typeof budget>,
) {
  const cat = await tx.category.findUnique({ where: { id: d.categoryId } });
  if (cat?.type !== "EXPENSE")
    throw new ApiError("برای بودجه‌بندی یک دسته هزینه انتخاب کنید.");
  return d;
}
export async function budgetsAt(tx: Prisma.TransactionClient, k: string) {
  const [budgets, totals] = await Promise.all([
    tx.budget.findMany({
      where: { month: k },
      include: { category: true },
      orderBy: { id: "asc" },
    }),
    tx.transaction.groupBy({
      where: {
        type: "EXPENSE",
        date: {
          gte: asDate(monthStart(k)),
          lt: asDate(monthStart(shiftMonth(k, 1))),
        },
      },
      by: ["categoryId"],
      _sum: { amount: true },
    }),
  ]);
  const by = new Map(totals.map((r) => [r.categoryId, r._sum.amount || 0]));
  return budgets.map((b) => ({ ...b, spent: by.get(b.categoryId) || 0 }));
}
export async function dashboard(selected?: string) {
  const now = today(),
    actual = monthOf(now),
    k = selected || actual;
  const start = monthStart(k),
    end = k === actual ? now : shiftDay(monthStart(shiftMonth(k, 1)), -1);
  const prior = Array.from({ length: 7 }, (_, i) => shiftMonth(k, i - 7));
  return db.$transaction(async (tx) => {
    const [rows, budgets, recent] = await Promise.all([
      tx.transaction.findMany({
        where: {
          date: { gte: asDate(monthStart(prior[0])), lte: asDate(end) },
        },
        select: { date: true, amount: true, type: true, category: true },
      }),
      budgetsAt(tx, k),
      tx.transaction.findMany({
        where: { date: { gte: asDate(start), lte: asDate(end) } },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "asc" }],
        take: 5,
        include,
      }),
    ]);
    const normalized = rows.map((r) => ({ ...r, key: iso(r.date) }));
    const between = (min: string, max: string) =>
      normalized.filter((r) => r.key >= min && r.key <= max);
    const summary = (range: typeof normalized) => {
      let expense = 0,
        income = 0;
      for (const r of range)
        if (r.type === "EXPENSE") expense += r.amount;
        else income += r.amount;
      return { expense, income, balance: income - expense };
    };
    const monthRows = between(start, end),
      weekRows = between(shiftDay(end, -6), end);
    const totals = summary(monthRows);
    const daySeries = (n: number) =>
      Array.from({ length: n }, (_, i) => {
        const d = shiftDay(end, i - n + 1);
        return { label: dayLabel(d), ...summary(between(d, d)) };
      });
    const daily = daySeries(12),
      weekly = daySeries(7);
    const monthly = Array.from({ length: 6 }, (_, i) => {
      const min = shiftDay(end, -29 + i * 5),
        max = shiftDay(min, 4);
      return { label: dayLabel(max), ...summary(between(min, max)) };
    });
    const progress = prior.map((p, i) => ({
      label: monthLabel(p).split(" ")[0],
      ...summary(
        between(monthStart(p), shiftDay(monthStart(prior[i + 1] ?? k), -1)),
      ),
    }));
    const ranks = (data: typeof normalized) => {
      const map = new Map<
        string,
        { category: (typeof data)[number]["category"]; amount: number }
      >();
      for (const r of data) {
        const n = map.get(r.category.id);
        if (n) n.amount += r.amount;
        else map.set(r.category.id, { category: r.category, amount: r.amount });
      }
      return [...map.values()].sort((a, b) => b.amount - a.amount);
    };
    const sumGroup = (b: string) =>
      summary(monthRows.filter((r) => r.category.bucket === b)).expense;
    const budgetGroups = [
      { name: "هزینه‌های ضروری", pct: 50, used: sumGroup("essential") },
      { name: "تفریحات و خواسته‌ها", pct: 30, used: sumGroup("wants") },
      { name: "پس‌انداز", pct: 20, used: totals.balance },
    ].map((g) => ({ ...g, target: Math.round((totals.income * g.pct) / 100) }));
    const base = daily.slice(0, -1).reduce((n, d) => n + d.expense, 0) / 11;
    return {
      today: now,
      month: k,
      ...totals,
      daily,
      weekly,
      monthly,
      progress,
      budgetGroups,
      budgets,
      recent,
      ranks: {
        weekly: ranks(weekRows),
        monthly: ranks(between(shiftDay(end, -29), end)),
      },
      alert: base > 0 && daily[11].expense > base * 1.25,
    };
  });
}
