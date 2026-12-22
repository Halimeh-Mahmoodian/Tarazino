import { body, handle, json } from "@/lib/api";
import { db } from "@/lib/db";
import { settings } from "@/lib/validation";
export const dynamic = "force-dynamic";
export const GET = () =>
  handle(async () =>
    json(
      await db.appSettings.upsert({ where: { id: 1 }, update: {}, create: {} }),
    ),
  );
export const PATCH = (req: Request) =>
  handle(async () => {
    const d = settings.partial().parse(await body(req));
    return json(
      await db.appSettings.upsert({ where: { id: 1 }, update: d, create: d }),
    );
  });
export const PUT = (req: Request) =>
  handle(async () => {
    const d = settings.parse(await body(req));
    return json(
      await db.appSettings.upsert({ where: { id: 1 }, update: d, create: d }),
    );
  });
