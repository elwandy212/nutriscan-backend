import { Elysia } from "elysia";

import { authPlugin } from "../../plugins/auth.plugin";

import { scanService } from "./scan.service";
import { createScanSchema, scanHistoryQuerySchema } from "./scan.schema";

import {
  successResponse,
  errorResponse,
} from "../../shared/utils/api-response";

export const scanRoute = new Elysia({
  prefix: "/scans",
})
  .use(authPlugin)

  // Create a scan history.
  .post(
    "/",
    async ({ auth, body, set }) => {
      if (!auth) {
        set.status = 401;
        return errorResponse("UNAUTHORIZED", "Authentication is required");
      }

      const scan = await scanService.createScan({
        userId: auth.user.id,
        barcode: body.barcode,
      });

      set.status = 201;
      return successResponse(scan);
    },
    {
      body: createScanSchema.body,
    },
  )

  // Get scan histories.
  .get(
    "/",
    async ({ auth, query, set }) => {
      if (!auth) {
        set.status = 401;
        return errorResponse("UNAUTHORIZED", "Authentication is required");
      }

      const result = await scanService.findScanHistories({
        userId: auth.user.id,
        filter: query.filter ?? "all",
        page: query.page ?? 1,
        limit: query.limit ?? 10,
      });

      return successResponse(result);
    },
    {
      query: scanHistoryQuerySchema.query,
    },
  );
