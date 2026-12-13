import type { TransformedProduct } from "./transform-product";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateProduct(product: TransformedProduct): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!product.product.barcode) {
    errors.push("Barcode is required");
  }

  if (product.product.barcode.length > 32) {
    errors.push("Barcode exceeds 32 characters");
  }

  if (!/^\d+$/.test(product.product.barcode)) {
    errors.push("Barcode must contain digits only");
  }

  if (!product.product.productName) {
    warnings.push("Product name is empty");
  }

  if (
    product.product.servingQuantity !== null &&
    product.product.servingQuantity < 0
  ) {
    errors.push("Serving quantity cannot be negative");
  }

  if (product.nutrition) {
    const nutrientFields = [
      "energyKcal",
      "energyKj",
      "fat",
      "saturatedFat",
      "carbohydrates",
      "sugars",
      "fiber",
      "proteins",
      "salt",
      "sodium",
    ] as const;

    for (const key of nutrientFields) {
      const value = product.nutrition[key];

      if (value !== null && value < 0) {
        errors.push(`${key} cannot be negative`);
      }
    }
  }

  if (product.offNutriScore?.grade) {
    const grade = product.offNutriScore.grade.toLowerCase();

    const validGrades = ["a", "b", "c", "d", "e", "not-applicable"];

    if (!validGrades.includes(grade)) {
      warnings.push(`Unexpected OFF Nutri-Score grade: ${grade}`);
    }
  }

  for (const image of product.images) {
    try {
      const url = new URL(image.imageUrl);

      if (url.protocol !== "https:" && url.protocol !== "http:") {
        errors.push(`Invalid image URL protocol: ${image.imageUrl}`);
      }
    } catch {
      errors.push(`Invalid image URL: ${image.imageUrl}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
