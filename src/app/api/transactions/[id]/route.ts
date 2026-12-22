import { ApiError, body, guard, handle, json } from "@/lib/api";
import { db } from "@/lib/db";
import { entryData, include } from "@/lib/finance";
import { entry, id } from "@/lib/validation";
type Context = { params: Promise<{ id: string }> };
const key = async (ctx: Context) => id.parse((await ctx.params).id);
export const GET = (_req: Request, ctx: Context) =>
  handle(async () => {
    const item = await db.transaction.findUnique({
      where: { id: await key(ctx) },
      include,
    });
    if (!item) throw new ApiError("تراکنش یافت نشد.", 404);
    return json(item);
  });
export const PUT = (req: Request, ctx: Context) =>
  handle(async () => {
    const d = entry.parse(await body(req));
    const item = await key(ctx);
    return json(
      await db.$transaction(async (tx) =>
        tx.transaction.update({
          where: { id: item },
          data: await entryData(tx, d),
          include,
        }),
      ),
    );
  });
export const DELETE = (req: Request, ctx: Context) =>
  handle(async () => {
    guard(req);
    await db.transaction.delete({ where: { id: await key(ctx) } });
    return json({ ok: true });
  });
