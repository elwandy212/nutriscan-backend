import { comparisonRepository } from "./comparison.repository";
import { productService } from "../products/product.service";
import { productMapper } from "../products/product.mapper";

export const comparisonService = {
  async createComparison(data: {
    userId: string;
    productAId: string;
    productBId: string;
  }) {
    if (data.productAId === data.productBId) {
      return {
        error: {
          code: "SAME_PRODUCT",
          message: "Cannot compare a product with itself",
        },
      };
    }

    const [productA, productB] = await Promise.all([
      productService.findDetailsById(data.productAId),
      productService.findDetailsById(data.productBId),
    ]);

    if (!productA || !productB) {
      return {
        error: {
          code: "PRODUCT_NOT_FOUND",
          message: "One or both products were not found",
        },
      };
    }

    const comparison = await comparisonRepository.create({
      userId: data.userId,
      productAId: data.productAId,
      productBId: data.productBId,
    });

    return {
      data: {
        id: comparison.id,
        comparedAt: comparison.comparedAt,
        productA,
        productB,
      },
    };
  },

  async findComparisonHistories(data: {
    userId: string;
    page: number;
    limit: number;
  }) {
    const offset = (data.page - 1) * data.limit;

    const [comparisons, total] = await Promise.all([
      comparisonRepository.findByUserId({
        userId: data.userId,
        limit: data.limit,
        offset,
      }),
      comparisonRepository.countByUserId(data.userId),
    ]);

    const items = comparisons.map((comparison) => ({
      id: comparison.id,
      comparedAt: comparison.comparedAt,
      productA: productMapper.toDetailsResponse(comparison.productA),
      productB: productMapper.toDetailsResponse(comparison.productB),
    }));

    return {
      items,
      pagination: {
        page: data.page,
        limit: data.limit,
        total,
        totalPages: Math.ceil(total / data.limit),
      },
    };
  },
};
