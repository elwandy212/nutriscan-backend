import { Elysia } from "elysia";

import { healthRoute } from "./routes/health.route";
import { productRoute } from "./modules/products/product.route";
import { authRoute } from "./modules/auth/auth.route";
import { scanRoute } from "./modules/scans/scan.route";
import { comparisonRoute } from "./modules/comparisons/comparison.route";

export const app = new Elysia()
  .use(healthRoute)
  .use(productRoute)
  .use(authRoute)
  .use(scanRoute)
  .use(comparisonRoute);
