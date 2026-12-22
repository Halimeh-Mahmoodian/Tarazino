import { ApiError, body, guard, handle, json } from "@/lib/api";
import { db } from "@/lib/db";
import { budgetData, budgetsAt } from "@/lib/finance";
import { budget, id } from "@/lib/validation";
type Context = { params: Promise<{ id: string }> };
const key = async (ctx: Context) => id.parse((await ctx.params).id);
export const GET = (_req: Request, ctx: Context) =>
  handle(async () => {
    const k = await key(ctx);
    return db.$transaction(async (tx) => {
      const b = await tx.budget.findUnique({ where: { id: k } });
      if (!b) throw new ApiError("بودجه یافت نشد.", 404);
      return json((await budgetsAt(tx, b.month)).find((x) => x.id === k));
    });
  });
export const PUT = (req: Request, ctx: Context) =>
  handle(async () => {
    const d = budget.parse(await body(req));
    const k = await key(ctx);
    return json(
      await db.$transaction(async (tx) =>
        tx.budget.update({
          where: { id: k },
          data: await budgetData(tx, d),
          include: { category: true },
        }),
      ),
    );
  });
export const DELETE = (req: Request, ctx: Context) =>
  handle(async () => {
    guard(req);
    await db.budget.delete({ where: { id: await key(ctx) } });
    return json({ ok: true });
  });
