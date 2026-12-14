import { eq } from "drizzle-orm";

import { db } from "../../db";
import { products } from "../../db/schema";

export type ProductDetails = NonNullable<
  Awaited<ReturnType<typeof productRepository.findDetailsByBarcode>>
>;

export const productRepository = {
  // Find basic product information by barcode.
  async findByBarcode(barcode: string) {
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.barcode, barcode))
      .limit(1);

    return product ?? null;
  },

  // Find product with its related data by barcode.
  async findDetailsByBarcode(barcode: string) {
    const product = await db.query.products.findFirst({
      where: eq(products.barcode, barcode),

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
    });

    return product ?? null;
  },

  async findDetailsById(productId: string) {
    const product = await db.query.products.findFirst({
      where: eq(products.id, productId),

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
    });

    return product ?? null;
  },
};
