import { Elysia } from "elysia";
import { healthRoute } from "./routes/health.route";

export const app = new Elysia().use(healthRoute);
