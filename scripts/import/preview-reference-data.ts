import { parseCsv } from "./parse-csv";
import { transformReferences } from "./transform-reference-data";

const filePath = Bun.argv[2];

if (!filePath) {
  throw new Error(
    "Usage: bun run scripts/import/preview-reference-data.ts <csv-file>",
  );
}

const brands = new Map<string, string>();
const categories = new Map<string, string>();
const countries = new Map<string, string>();
const skippedCountries = new Map<string, number>();

let totalRows = 0;
let countryMismatchRows = 0;
const warningSamples: string[] = [];

for await (const row of parseCsv(filePath)) {
  totalRows++;

  const references = transformReferences(row);

  for (const brand of references.brands) {
    brands.set(brand.name.toLowerCase(), brand.name);
  }

  for (const category of references.categories) {
    categories.set(category.offTag, category.name);
  }

  for (const country of references.countries) {
    countries.set(country.code, country.name);
  }

  for (const country of references.skippedCountries) {
    const key = `${country.code} | ${country.name}`;

    skippedCountries.set(key, (skippedCountries.get(key) ?? 0) + 1);
  }

  if (references.warnings.length > 0) {
    countryMismatchRows++;

    if (warningSamples.length < 10) {
      warningSamples.push(`${row.barcode}: ${references.warnings.join("; ")}`);
    }
  }
}

console.log("\nREFERENCE DATA PREVIEW");
console.log("======================");
console.log("Total products scanned:", totalRows);
console.log("Unique brands:", brands.size);
console.log("Unique categories:", categories.size);
console.log("Unique countries:", countries.size);
console.log("Country mismatch rows:", countryMismatchRows);

console.log("\nBRAND SAMPLES");
console.log([...brands.values()].slice(0, 15));

console.log("\nCATEGORY SAMPLES");
console.log(
  [...categories.entries()]
    .slice(0, 15)
    .map(([offTag, name]) => ({ offTag, name })),
);

console.log("\nCOUNTRY REFERENCES");
console.log(
  [...countries.entries()].map(([code, name]) => ({
    code,
    name,
  })),
);

console.log("\nWARNING SAMPLES");
console.log(warningSamples);

console.log("\nSKIPPED COUNTRY REFERENCES");

console.log(
  [...skippedCountries.entries()].map(([reference, count]) => ({
    reference,
    count,
  })),
);

console.log(
  "Total skipped references:",
  [...skippedCountries.values()].reduce((total, count) => total + count, 0),
);
