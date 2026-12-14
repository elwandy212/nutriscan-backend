import { Elysia } from "elysia";

import { productService } from "./product.service";
import { barcodeParamsSchema, productIdParamsSchema } from "./product.schema";

import {
  successResponse,
  errorResponse,
} from "../../shared/utils/api-response";

export const productRoute = new Elysia({
  prefix: "/products",
})
  .get(
    "/barcode/:barcode",
    async ({ params, set }) => {
      const product = await productService.findDetailsByBarcode(params.barcode);

      if (!product) {
        set.status = 404;
        return errorResponse("PRODUCT_NOT_FOUND", "Product was not found");
      }

      return successResponse(product);
    },
    {
      params: barcodeParamsSchema,
    },
  )
  .get(
    "/:productId",
    async ({ params, set }) => {
      const product = await productService.findDetailsById(params.productId);

      if (!product) {
        set.status = 404;
        return errorResponse("PRODUCT_NOT_FOUND", "Product was not found");
      }

      return successResponse(product);
    },
    {
      params: productIdParamsSchema,
    },
  );
