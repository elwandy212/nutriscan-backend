import { t } from "elysia";

export const createScanSchema = {
  body: t.Object({
    barcode: t.String({
      minLength: 1,
      maxLength: 32,
    }),
  }),
};

export const scanHistoryQuerySchema = {
  query: t.Object({
    filter: t.Optional(
      t.Union([t.Literal("all"), t.Literal("found"), t.Literal("not_found")]),
    ),

    page: t.Optional(
      t.Numeric({
        minimum: 1,
        default: 1,
      }),
    ),

    limit: t.Optional(
      t.Numeric({
        minimum: 1,
        maximum: 100,
        default: 10,
      }),
    ),
  }),
};
