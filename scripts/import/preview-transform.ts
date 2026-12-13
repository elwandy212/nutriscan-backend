import { parseCsv } from "./parse-csv";
import { transformProduct } from "./transform-product";
import { validateProduct } from "./validate-product";

const filePath = Bun.argv[2];

if (!filePath) {
  throw new Error(
    "Usage: bun run scripts/import/preview-transform.ts <csv-file>",
  );
}

let count = 0;
let valid = 0;
let invalid = 0;
let warnings = 0;

const warningCounts = new Map<string, number>();
const warningSamples = new Map<string, string[]>();

for await (const row of parseCsv(filePath)) {
  const product = transformProduct(row);
  const result = validateProduct(product);

  count++;

  if (result.valid) valid++;
  else invalid++;

  warnings += result.warnings.length;

  for (const warning of result.warnings) {
    warningCounts.set(warning, (warningCounts.get(warning) ?? 0) + 1);

    const samples = warningSamples.get(warning) ?? [];

    if (samples.length < 5) {
      samples.push(product.product.barcode);
    }

    warningSamples.set(warning, samples);
  }

  if (count <= 3) {
    console.log(`\nPRODUCT ${count}`);
    console.dir(product, { depth: null });
    console.log("Validation:", result);
  }
}

console.log("\nTRANSFORM SUMMARY");
console.log({
  total: count,
  valid,
  invalid,
  warningCount: warnings,
});

console.log("\nWARNING BREAKDOWN");

for (const [warning, count] of warningCounts) {
  console.log(`\n${warning}: ${count}`);

  console.log("Sample barcodes:", warningSamples.get(warning));
}
