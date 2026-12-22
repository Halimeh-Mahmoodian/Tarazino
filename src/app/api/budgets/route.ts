import { body, handle, json } from "@/lib/api";
import { monthOf, today } from "@/lib/calendar";
import { db } from "@/lib/db";
import { budgetData, budgetsAt } from "@/lib/finance";
import { budget, month } from "@/lib/validation";
export const dynamic = "force-dynamic";
export const GET = (req: Request) =>
  handle(async () => {
    const k = month.parse(
      new URL(req.url).searchParams.get("month") ?? monthOf(today()),
    );
    return json(await db.$transaction((tx) => budgetsAt(tx, k)));
  });
export const POST = (req: Request) =>
  handle(async () => {
    const d = budget.parse(await body(req));
    return json(
      await db.$transaction(async (tx) =>
        tx.budget.create({
          data: await budgetData(tx, d),
          include: { category: true },
        }),
      ),
      201,
    );
  });
