import { PrismaClient } from "@prisma/client";
const scope = globalThis as typeof globalThis & { rialDb?: PrismaClient };
export const db = scope.rialDb ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") scope.rialDb = db;
