import { t } from "elysia";

export const barcodeParamsSchema = t.Object({
  barcode: t.String({
    minLength: 1,
    maxLength: 32,
  }),
});
