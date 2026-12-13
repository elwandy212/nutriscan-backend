import { sql } from "drizzle-orm";
import { db, client } from "./index";

try {
  const result = await db.execute(sql`SELECT current_database() AS database`);
  console.log("Database connected:", result);
} catch (error) {
  console.error("Database connection failed:", error);
  process.exitCode = 1;
} finally {
  await client.end();
}
