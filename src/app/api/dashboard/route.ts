import { handle, json } from "@/lib/api";
import { dashboard } from "@/lib/finance";
import { month } from "@/lib/validation";
export const dynamic = "force-dynamic";
export const GET = (req: Request) =>
  handle(async () =>
    json(
      await dashboard(
        month
          .optional()
          .parse(new URL(req.url).searchParams.get("month") ?? undefined),
      ),
    ),
  );
