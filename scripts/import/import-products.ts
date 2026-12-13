import type { TransactionSql } from "postgres";

import { client } from "../../src/db";
import { parseCsv } from "./parse-csv";
import { transformProduct } from "./transform-product";
import { validateProduct } from "./validate-product";
import type { TransformedProduct } from "./transform-product";

const BATCH_SIZE = 500;

type SqlValue = string | number | null;

interface ProductRow {
  id: string;
  barcode: string;
}

interface ImportRecord {
  barcode: string;
  data: TransformedProduct;
}

interface BatchOptions {
  table: string;
  columns: string[];
  rows: SqlValue[][];
  conflictColumn: string;
  updateColumns?: string[];
  jsonbColumns?: number[];
  returning?: string;
}

function buildPlaceholders(
  rowCount: number,
  columnCount: number,
  jsonbColumns: number[] = [],
): string {
  return Array.from({ length: rowCount }, (_, rowIndex) => {
    const placeholders = Array.from(
      { length: columnCount },
      (_, columnIndex) => {
        const parameter = `$${rowIndex * columnCount + columnIndex + 1}`;

        return jsonbColumns.includes(columnIndex)
          ? `${parameter}::jsonb`
          : parameter;
      },
    );

    return `(${placeholders.join(", ")})`;
  }).join(", ");
}

async function insertBatches(
  tx: TransactionSql,
  options: BatchOptions,
): Promise<ProductRow[]> {
  const {
    table,
    columns,
    rows,
    conflictColumn,
    updateColumns = [],
    jsonbColumns = [],
    returning,
  } = options;

  const returnedRows: ProductRow[] = [];

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);

    if (batch.length === 0) continue;

    const placeholders = buildPlaceholders(
      batch.length,
      columns.length,
      jsonbColumns,
    );

    const updateClause =
      updateColumns.length > 0
        ? `DO UPDATE SET ${updateColumns
            .map((column) => `${column} = EXCLUDED.${column}`)
            .join(", ")}`
        : "DO NOTHING";

    const returningClause = returning ? `RETURNING ${returning}` : "";

    const query = `
      INSERT INTO ${table} (${columns.join(", ")})
      VALUES ${placeholders}
      ON CONFLICT (${conflictColumn}) ${updateClause}
      ${returningClause}
    `;

    const result = await tx.unsafe(
      query,
      batch.flat() as (string | number | null)[],
    );

    if (returning) {
      returnedRows.push(...(result as unknown as ProductRow[]));
    }
  }

  return returnedRows;
}

async function deleteProductChildren(
  tx: TransactionSql,
  table: string,
  productIds: string[],
): Promise<void> {
  for (let i = 0; i < productIds.length; i += BATCH_SIZE) {
    const batch = productIds.slice(i, i + BATCH_SIZE);

    const placeholders = batch.map((_, index) => `$${index + 1}`).join(", ");

    await tx.unsafe(
      `DELETE FROM ${table}
       WHERE product_id IN (${placeholders})`,
      batch,
    );
  }
}

function buildNutritionRows(
  records: ImportRecord[],
  productIdByBarcode: Map<string, string>,
): SqlValue[][] {
  return records.flatMap(({ barcode, data }) => {
    if (!data.nutrition) return [];

    const productId = productIdByBarcode.get(barcode);

    if (!productId) {
      throw new Error(`Product ID not found: ${barcode}`);
    }

    const nutrition = data.nutrition;

    return [
      [
        productId,
        nutrition.nutritionBasis,
        nutrition.energyKcal,
        nutrition.energyKj,
        nutrition.fat,
        nutrition.saturatedFat,
        nutrition.carbohydrates,
        nutrition.sugars,
        nutrition.fiber,
        nutrition.proteins,
        nutrition.salt,
        nutrition.sodium,
      ],
    ];
  });
}

function buildIngredientRows(
  records: ImportRecord[],
  productIdByBarcode: Map<string, string>,
): SqlValue[][] {
  return records.flatMap(({ barcode, data }) => {
    if (!data.ingredients) return [];

    const productId = productIdByBarcode.get(barcode);

    if (!productId) {
      throw new Error(`Product ID not found: ${barcode}`);
    }

    return [
      [
        productId,
        data.ingredients.ingredientsText,
        data.ingredients.allergens,
        data.ingredients.traces,
        JSON.stringify(data.ingredients.ingredientsAnalysisTags),
      ],
    ];
  });
}

function buildImageRows(
  records: ImportRecord[],
  productIdByBarcode: Map<string, string>,
): SqlValue[][] {
  return records.flatMap(({ barcode, data }) => {
    const productId = productIdByBarcode.get(barcode);

    if (!productId) {
      throw new Error(`Product ID not found: ${barcode}`);
    }

    return data.images.map((image) => [
      productId,
      image.imageType,
      image.imageUrl,
      image.imageSmallUrl,
    ]);
  });
}

function buildNutriScoreRows(
  records: ImportRecord[],
  productIdByBarcode: Map<string, string>,
): SqlValue[][] {
  return records.flatMap(({ barcode, data }) => {
    if (!data.offNutriScore) return [];

    const productId = productIdByBarcode.get(barcode);

    if (!productId) {
      throw new Error(`Product ID not found: ${barcode}`);
    }

    return [[productId, data.offNutriScore.score, data.offNutriScore.grade]];
  });
}

async function main() {
  const csvPath = Bun.argv[2];

  if (!csvPath) {
    throw new Error(
      "CSV path is required.\n" +
        "Example: bun run import:products ../data-preprocessing/output/nutriscan_products_indonesia.csv",
    );
  }

  console.log("Reading and validating CSV...");

  const records: ImportRecord[] = [];

  const seenBarcodes = new Set<string>();

  let totalRows = 0;
  let totalWarnings = 0;

  for await (const row of parseCsv(csvPath)) {
    totalRows++;

    const data = transformProduct(row);
    const validation = validateProduct(data);

    if (!validation.valid) {
      throw new Error(
        `Invalid product at CSV row ${totalRows + 1} ` +
          `(barcode: ${data.product.barcode}):\n` +
          validation.errors.join("\n"),
      );
    }

    if (seenBarcodes.has(data.product.barcode)) {
      throw new Error(`Duplicate barcode found: ${data.product.barcode}`);
    }

    seenBarcodes.add(data.product.barcode);

    totalWarnings += validation.warnings.length;

    records.push({
      barcode: data.product.barcode,
      data,
    });
  }

  if (records.length === 0) {
    throw new Error("CSV contains no products.");
  }

  console.log("\nCSV validation completed.");
  console.log({
    totalRows,
    validProducts: records.length,
    invalidProducts: 0,
    totalWarnings,
  });

  console.log("\nStarting product import transaction...");

  const result = await client.begin(async (tx) => {
    // 1. Upsert products.
    const productRows: SqlValue[][] = records.map(({ data }) => {
      const product = data.product;

      return [
        product.barcode,
        product.productName,
        product.genericName,
        product.quantity,
        product.servingSize,
        product.servingQuantity,
        product.offUrl,
      ];
    });

    const insertedProducts = await insertBatches(tx, {
      table: "products",
      columns: [
        "barcode",
        "product_name",
        "generic_name",
        "quantity",
        "serving_size",
        "serving_quantity",
        "off_url",
      ],
      rows: productRows,
      conflictColumn: "barcode",
      updateColumns: [
        "product_name",
        "generic_name",
        "quantity",
        "serving_size",
        "serving_quantity",
        "off_url",
        "updated_at",
      ],
      returning: "id, barcode",
    });

    const productIdByBarcode = new Map<string, string>(
      insertedProducts.map((product) => [product.barcode, product.id]),
    );

    if (productIdByBarcode.size !== records.length) {
      throw new Error(
        `Expected ${records.length} products, ` +
          `but received ${productIdByBarcode.size} product IDs.`,
      );
    }

    const productIds = [...productIdByBarcode.values()];

    // 2. Replace child data for imported products.
    // This prevents stale rows and duplicate images on re-import.
    await deleteProductChildren(tx, "product_nutrition", productIds);
    await deleteProductChildren(tx, "product_ingredients", productIds);
    await deleteProductChildren(tx, "product_images", productIds);
    await deleteProductChildren(tx, "product_off_nutri_scores", productIds);

    // 3. Insert nutrition.
    const nutritionRows = buildNutritionRows(records, productIdByBarcode);

    await insertBatches(tx, {
      table: "product_nutrition",
      columns: [
        "product_id",
        "nutrition_basis",
        "energy_kcal",
        "energy_kj",
        "fat",
        "saturated_fat",
        "carbohydrates",
        "sugars",
        "fiber",
        "proteins",
        "salt",
        "sodium",
      ],
      rows: nutritionRows,
      conflictColumn: "product_id",
    });

    // 4. Insert ingredients.
    const ingredientRows = buildIngredientRows(records, productIdByBarcode);

    await insertBatches(tx, {
      table: "product_ingredients",
      columns: [
        "product_id",
        "ingredients_text",
        "allergens",
        "traces",
        "ingredients_analysis_tags",
      ],
      rows: ingredientRows,
      conflictColumn: "product_id",
      jsonbColumns: [4],
    });

    // 5. Insert images.
    const imageRows = buildImageRows(records, productIdByBarcode);

    await insertBatches(tx, {
      table: "product_images",
      columns: ["product_id", "image_type", "image_url", "image_small_url"],
      rows: imageRows,
      conflictColumn: "id",
    });

    // 6. Insert OFF Nutri-Score.
    const nutriScoreRows = buildNutriScoreRows(records, productIdByBarcode);

    await insertBatches(tx, {
      table: "product_off_nutri_scores",
      columns: ["product_id", "score", "grade"],
      rows: nutriScoreRows,
      conflictColumn: "product_id",
    });

    return {
      products: productIdByBarcode.size,
      nutrition: nutritionRows.length,
      ingredients: ingredientRows.length,
      images: imageRows.length,
      offNutriScores: nutriScoreRows.length,
    };
  });

  console.log("\nPRODUCT IMPORT COMPLETED");
  console.log("========================");
  console.log(result);
}

main()
  .catch((error) => {
    console.error("\nPRODUCT IMPORT FAILED");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
