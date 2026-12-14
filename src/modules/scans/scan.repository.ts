import { and, count, desc, eq, isNotNull, isNull, type SQL } from "drizzle-orm";

import { db } from "../../db";
import { products, scanHistories } from "../../db/schema";

export type ScanProductFilter = "all" | "found" | "not_found";

function getProductFilterCondition(filter: ScanProductFilter): SQL | undefined {
  if (filter === "found") {
    return isNotNull(scanHistories.productId);
  }

  if (filter === "not_found") {
    return isNull(scanHistories.productId);
  }

  return undefined;
}

export const scanRepository = {
  async findProductByBarcode(barcode: string) {
    const [product] = await db
      .select({
        id: products.id,
      })
      .from(products)
      .where(eq(products.barcode, barcode))
      .limit(1);

    return product ?? null;
  },

  async create(data: {
    userId: string;
    productId: string | null;
    scannedBarcode: string;
  }) {
    const [scan] = await db.insert(scanHistories).values(data).returning();

    return scan;
  },

  async findByUserId(data: {
    userId: string;
    filter: ScanProductFilter;
    limit: number;
    offset: number;
  }) {
    const productFilter = getProductFilterCondition(data.filter);

    return db.query.scanHistories.findMany({
      where: productFilter
        ? (scan, { and, eq }) =>
            and(eq(scan.userId, data.userId), productFilter)
        : eq(scanHistories.userId, data.userId),

      with: {
        product: true,
      },

      orderBy: [desc(scanHistories.scannedAt)],
      limit: data.limit,
      offset: data.offset,
    });
  },

  async countByUserId(data: { userId: string; filter: ScanProductFilter }) {
    const productFilter = getProductFilterCondition(data.filter);

    const [result] = await db
      .select({
        total: count(),
      })
      .from(scanHistories)
      .where(
        productFilter
          ? and(eq(scanHistories.userId, data.userId), productFilter)
          : eq(scanHistories.userId, data.userId),
      );

    return result.total;
  },
};
