import { Prisma } from "@prisma/client";
import { body, handle, json } from "@/lib/api";
import { asDate, monthStart, shiftMonth } from "@/lib/calendar";
import { db } from "@/lib/db";
import { entryData, include } from "@/lib/finance";
import { entry, query } from "@/lib/validation";
export const dynamic = "force-dynamic";
export const GET = (req: Request) =>
  handle(async () => {
    const q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
    const and: Prisma.TransactionWhereInput[] = [];
    if (q.month)
      and.push({
        date: {
          gte: asDate(monthStart(q.month)),
          lt: asDate(monthStart(shiftMonth(q.month, 1))),
        },
      });
    if (q.from || q.to)
      and.push({
        date: {
          gte: q.from ? asDate(q.from) : undefined,
          lte: q.to ? asDate(q.to) : undefined,
        },
      });
    const where: Prisma.TransactionWhereInput = {
      AND: and,
      type: q.type,
      accountId: q.accountId,
      method: q.method,
      amount: { gte: q.min, lte: q.max },
    };
    const size = 25;
    const [items, total] = await db.$transaction([
      db.transaction.findMany({
        where,
        include,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "asc" }],
        skip: (q.page - 1) * size,
        take: size,
      }),
      db.transaction.count({ where }),
    ]);
    return json({
      items,
      total,
      page: q.page,
      pages: Math.max(1, Math.ceil(total / size)),
    });
  });
export const POST = (req: Request) =>
  handle(async () => {
    const d = entry.parse(await body(req));
    return json(
      await db.$transaction(async (tx) =>
        tx.transaction.create({ data: await entryData(tx, d), include }),
      ),
      201,
    );
  });
