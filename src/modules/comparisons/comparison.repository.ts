import { count, desc, eq } from "drizzle-orm";

import { db } from "../../db";
import { productComparisonHistories } from "../../db/schema";

export const comparisonRepository = {
  // Create a comparison history.
  async create(data: {
    userId: string;
    productAId: string;
    productBId: string;
  }) {
    const [comparison] = await db
      .insert(productComparisonHistories)
      .values(data)
      .returning();

    return comparison;
  },

  // Find comparison histories belonging to a user.
  async findByUserId(data: { userId: string; limit: number; offset: number }) {
    return db.query.productComparisonHistories.findMany({
      where: eq(productComparisonHistories.userId, data.userId),

      with: {
        productA: {
          with: {
            brands: {
              with: {
                brand: true,
              },
            },
            categories: {
              with: {
                category: true,
              },
            },
            countries: {
              with: {
                country: true,
              },
            },
            nutrition: true,
            ingredients: true,
            images: true,
            offNutriScore: true,
            analysisResult: true,
          },
        },

        productB: {
          with: {
            brands: {
              with: {
                brand: true,
              },
            },
            categories: {
              with: {
                category: true,
              },
            },
            countries: {
              with: {
                country: true,
              },
            },
            nutrition: true,
            ingredients: true,
            images: true,
            offNutriScore: true,
            analysisResult: true,
          },
        },
      },

      orderBy: [desc(productComparisonHistories.comparedAt)],
      limit: data.limit,
      offset: data.offset,
    });
  },

  // Count comparison histories belonging to a user.
  async countByUserId(userId: string) {
    const [result] = await db
      .select({
        total: count(),
      })
      .from(productComparisonHistories)
      .where(eq(productComparisonHistories.userId, userId));

    return result.total;
  },
};
