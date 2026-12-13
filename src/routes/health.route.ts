import { Elysia } from "elysia";
import { sql } from "drizzle-orm";
import { db } from "../db";

export const healthRoute = new Elysia({
  prefix: "/health",
})
  .get("/", () => ({
    status: "ok",
    service: "nutriscan-api",
    timestamp: new Date().toISOString(),
  }))
  .get("/db", async () => {
    await db.execute(sql`SELECT 1`);

    return {
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    };
  });
