import { t } from "elysia";

export const createComparisonSchema = t.Object({
  productAId: t.String({
    format: "uuid",
  }),
  productBId: t.String({
    format: "uuid",
  }),
});

export const comparisonHistoryQuerySchema = t.Object({
  page: t.Optional(
    t.Numeric({
      minimum: 1,
    }),
  ),
  limit: t.Optional(
    t.Numeric({
      minimum: 1,
      maximum: 100,
    }),
  ),
});
