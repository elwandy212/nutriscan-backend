import { t } from "elysia";

export const barcodeParamsSchema = t.Object({
  barcode: t.String({
    minLength: 1,
    maxLength: 32,
  }),
});

export const productIdParamsSchema = t.Object({
  productId: t.String({
    format: "uuid",
  }),
});
