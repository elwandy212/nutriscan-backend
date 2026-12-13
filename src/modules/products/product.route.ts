import { Elysia } from "elysia";

import { productService } from "./product.service";
import { barcodeParamsSchema } from "./product.schema";

export const productRoute = new Elysia({
  prefix: "/products",
}).get(
  "/barcode/:barcode",
  async ({ params, set }) => {
    const product = await productService.findByBarcode(params.barcode);

    if (!product) {
      set.status = 404;

      return {
        success: false,
        error: {
          code: "PRODUCT_NOT_FOUND",
          message: "Product was not found",
          details: null,
        },
        meta: null,
      };
    }

    return {
      success: true,
      data: product,
      meta: null,
    };
  },
  {
    params: barcodeParamsSchema,
  },
);
