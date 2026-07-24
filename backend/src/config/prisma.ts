// A single shared PrismaClient instance for the whole app.
//
// Why a singleton: each PrismaClient opens its own connection pool to
// Postgres. Creating a new one per request (an easy mistake when you're
// used to importing things freely) exhausts the database's max connection
// limit under load. One shared instance, imported everywhere, is the
// documented Prisma best practice.

import { PrismaClient } from "@prisma/client";
import { env } from "./env";

export const prisma = new PrismaClient({
  log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});
