import { Elysia } from "elysia";

import { healthRoute } from "./routes/health.route";
import { productRoute } from "./modules/products/product.route";
import { authRoute } from "./modules/auth/auth.route";

export const app = new Elysia()
  .use(healthRoute)
  .use(productRoute)
  .use(authRoute);
