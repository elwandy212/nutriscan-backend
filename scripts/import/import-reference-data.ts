import { client } from "../../src/db";
import { parseCsv } from "./parse-csv";
import { transformReferences } from "./transform-reference-data";
import type { TransactionSql } from "postgres";

const BATCH_SIZE = 500;

interface ProductReferenceRows {
  barcode: string;
  brands: string[];
  categories: {
    offTag: string;
    name: string;
  }[];
  countries: {
    code: string;
    name: string;
  }[];
}

function uniqueBy<T>(items: T[], getKey: (item: T) => string): T[] {
  const map = new Map<string, T>();

  for (const item of items) {
    map.set(getKey(item), item);
  }

  return [...map.values()];
}

async function insertBatches(
  tx: TransactionSql,
  table: string,
  columns: string,
  rows: (string | null)[][],
  conflictColumn: string,
): Promise<void> {
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);

    if (batch.length === 0) continue;

    const values: (string | null)[] = [];

    const placeholders = batch.map((row, rowIndex) => {
      const rowPlaceholders = row.map((value, colIndex) => {
        values.push(value);

        return `$${rowIndex * row.length + colIndex + 1}`;
      });

      return `(${rowPlaceholders.join(", ")})`;
    });

    await tx.unsafe(
      `INSERT INTO ${table} (${columns})
       VALUES ${placeholders.join(", ")}
       ON CONFLICT (${conflictColumn}) DO NOTHING`,
      values,
    );
  }
}

async function main() {
  const csvPath = Bun.argv[2];

  if (!csvPath) {
    throw new Error(
      "CSV path is required.\n" +
        "Example: bun run scripts/import/import-reference-data.ts ../data-preprocessing/output/nutriscan_products_indonesia.csv",
    );
  }

  console.log("Reading CSV reference data...");

  const productReferences: ProductReferenceRows[] = [];

  const allBrands: { name: string }[] = [];
  const allCategories: { offTag: string; name: string }[] = [];
  const allCountries: { code: string; name: string }[] = [];

  let totalProducts = 0;
  let totalWarnings = 0;
  let totalSkippedCountryReferences = 0;

  for await (const row of parseCsv(csvPath)) {
    totalProducts++;

    const references = transformReferences(row);

    totalWarnings += references.warnings.length;
    totalSkippedCountryReferences += references.skippedCountries.length;

    const barcode = row.barcode?.trim();

    if (!barcode) {
      throw new Error(`Empty barcode at CSV row ${totalProducts + 1}`);
    }

    const brands = references.brands.map((item) => item.name);

    productReferences.push({
      barcode,
      brands,
      categories: references.categories,
      countries: references.countries,
    });

    allBrands.push(...references.brands);
    allCategories.push(...references.categories);
    allCountries.push(...references.countries);
  }

  const brands = uniqueBy(allBrands, (item) => item.name.toLowerCase());

  const categories = uniqueBy(allCategories, (item) => item.offTag);

  const countries = uniqueBy(allCountries, (item) => item.code);

  console.log("CSV summary:");
  console.log({
    totalProducts,
    uniqueBrands: brands.length,
    uniqueCategories: categories.length,
    uniqueCountries: countries.length,
    totalWarnings,
    totalSkippedCountryReferences,
  });

  console.log("\nStarting database transaction...");

  const result = await client.begin(async (tx) => {
    // 1. Pastikan seluruh produk dari CSV sudah ada.
    const existingProducts = await tx`
      SELECT barcode, id
      FROM products
    `;

    const productIdByBarcode = new Map<string, string>(
      existingProducts.map((product) => [product.barcode, product.id]),
    );

    const missingProducts = productReferences.filter(
      (item) => !productIdByBarcode.has(item.barcode),
    );

    if (missingProducts.length > 0) {
      throw new Error(
        `${missingProducts.length} products from CSV are missing in database. ` +
          "Import products first.",
      );
    }

    // 2. Upsert master reference data.
    await insertBatches(
      tx,
      "brands",
      "name",
      brands.map((item) => [item.name]),
      "name",
    );

    await insertBatches(
      tx,
      "categories",
      "off_tag, name",
      categories.map((item) => [item.offTag, item.name]),
      "off_tag",
    );

    await insertBatches(
      tx,
      "countries",
      "code, name",
      countries.map((item) => [item.code, item.name]),
      "code",
    );

    // 3. Ambil ID reference data setelah upsert.
    const [brandRows, categoryRows, countryRows] = await Promise.all([
      tx`SELECT id, name FROM brands`,
      tx`SELECT id, off_tag FROM categories`,
      tx`SELECT id, code FROM countries`,
    ]);

    const brandIdByName = new Map<string, string>(
      brandRows.map((item) => [item.name.toLowerCase(), item.id]),
    );

    const categoryIdByTag = new Map<string, string>(
      categoryRows.map((item) => [item.off_tag, item.id]),
    );

    const countryIdByCode = new Map<string, string>(
      countryRows.map((item) => [item.code, item.id]),
    );

    // 4. Siapkan relasi produk.
    const productBrandRows: (string | null)[][] = [];
    const productCategoryRows: (string | null)[][] = [];
    const productCountryRows: (string | null)[][] = [];

    for (const item of productReferences) {
      const productId = productIdByBarcode.get(item.barcode)!;

      for (const brandName of item.brands) {
        const brandId = brandIdByName.get(brandName.toLowerCase());

        if (!brandId) {
          throw new Error(`Brand ID not found: ${brandName}`);
        }

        productBrandRows.push([productId, brandId]);
      }

      for (const category of item.categories) {
        const categoryId = categoryIdByTag.get(category.offTag);

        if (!categoryId) {
          throw new Error(`Category ID not found: ${category.offTag}`);
        }

        productCategoryRows.push([productId, categoryId]);
      }

      for (const country of item.countries) {
        const countryId = countryIdByCode.get(country.code);

        if (!countryId) {
          throw new Error(`Country ID not found: ${country.code}`);
        }

        productCountryRows.push([productId, countryId, "sale"]);
      }
    }

    // 5. Deduplicate relationship rows.
    const uniqueProductBrandRows = uniqueBy(
      productBrandRows,
      (item) => `${item[0]}:${item[1]}`,
    );

    const uniqueProductCategoryRows = uniqueBy(
      productCategoryRows,
      (item) => `${item[0]}:${item[1]}`,
    );

    const uniqueProductCountryRows = uniqueBy(
      productCountryRows,
      (item) => `${item[0]}:${item[1]}:${item[2]}`,
    );

    // 6. Insert relationships in batches.
    await insertBatches(
      tx,
      "product_brands",
      "product_id, brand_id",
      uniqueProductBrandRows,
      "product_id, brand_id",
    );

    await insertBatches(
      tx,
      "product_categories",
      "product_id, category_id",
      uniqueProductCategoryRows,
      "product_id, category_id",
    );

    await insertBatches(
      tx,
      "product_countries",
      "product_id, country_id, country_type",
      uniqueProductCountryRows,
      "product_id, country_id, country_type",
    );

    return {
      productsFound: existingProducts.length,
      brands: brands.length,
      categories: categories.length,
      countries: countries.length,
      productBrands: uniqueProductBrandRows.length,
      productCategories: uniqueProductCategoryRows.length,
      productCountries: uniqueProductCountryRows.length,
    };
  });

  console.log("\nREFERENCE DATA IMPORT COMPLETED");
  console.log("===============================");
  console.log(result);
}

main()
  .catch((error) => {
    console.error("\nREFERENCE DATA IMPORT FAILED");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
