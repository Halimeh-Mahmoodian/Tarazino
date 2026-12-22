import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { badInput } from "./validation";
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function handle(action: () => Promise<Response>) {
  try {
    return await action();
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, e.status);
    if (e instanceof ZodError || e instanceof SyntaxError)
      return json({ error: badInput }, 400);
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2025")
        return json({ error: "مورد موردنظر یافت نشد." }, 404);
      if (e.code === "P2002")
        return json({ error: "این مورد از قبل ثبت شده است." }, 409);
      if (e.code === "P2003")
        return json({ error: "دسته‌بندی یا حساب بانکی معتبر نیست." }, 400);
    }
    console.error(e);
    return json(
      { error: "ارتباط با پایگاه داده برقرار نشد. دوباره تلاش کنید." },
      500,
    );
  }
}
export function guard(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  // Preview deployments may rewrite Host, but browsers still supply Fetch Metadata.
  if (site && site !== "same-origin" && site !== "none")
    throw new ApiError("درخواست از این مبدأ مجاز نیست.", 403);
  if (
    !site &&
    req.headers.has("origin") &&
    req.headers.get("origin") !== new URL(req.url).origin
  )
    throw new ApiError("مبدأ درخواست معتبر نیست.", 403);
}
export async function body(req: Request, max = 20000) {
  guard(req);
  if (!/^application\/json(?:;|$)/i.test(req.headers.get("content-type") || ""))
    throw new ApiError("فرمت درخواست باید JSON باشد.", 415);
  if (Number(req.headers.get("content-length")) > max)
    throw new ApiError("حجم داده بیش از حد مجاز است.", 413);
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError(badInput);
  const decoder = new TextDecoder();
  let size = 0,
    text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw new ApiError("حجم داده بیش از حد مجاز است.", 413);
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}
