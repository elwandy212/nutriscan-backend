import { Elysia } from "elysia";
import { authPlugin } from "../../plugins/auth.plugin";
import {
  errorResponse,
  successResponse,
} from "../../shared/utils/api-response";
import { comparisonService } from "./comparison.service";
import {
  comparisonHistoryQuerySchema,
  createComparisonSchema,
} from "./comparison.schema";

export const comparisonRoute = new Elysia({
  prefix: "/comparisons",
})
  .use(authPlugin)

  .post(
    "/",
    async ({ body, set, auth }) => {
      if (!auth) {
        set.status = 401;
        return errorResponse("UNAUTHORIZED", "Authentication is required");
      }

      const result = await comparisonService.createComparison({
        userId: auth.user.id,
        productAId: body.productAId,
        productBId: body.productBId,
      });

      if (result.error) {
        if (result.error.code === "SAME_PRODUCT") {
          set.status = 400;
        } else {
          set.status = 404;
        }

        return errorResponse(result.error.code, result.error.message);
      }

      set.status = 201;
      return successResponse(result.data);
    },
    {
      body: createComparisonSchema,
    },
  )

  .get(
    "/",
    async ({ query, set, auth }) => {
      if (!auth) {
        set.status = 401;
        return errorResponse("UNAUTHORIZED", "Authentication is required");
      }

      const result = await comparisonService.findComparisonHistories({
        userId: auth.user.id,
        page: query.page ?? 1,
        limit: query.limit ?? 10,
      });

      return successResponse(result);
    },
    {
      query: comparisonHistoryQuerySchema,
    },
  );
