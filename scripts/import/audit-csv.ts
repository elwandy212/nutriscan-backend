import { parseCsv } from "./parse-csv";

const filePath = Bun.argv[2];

if (!filePath) {
  console.error("Usage: bun run scripts/import/audit-csv.ts <csv-file>");
  process.exit(1);
}

let totalRows = 0;
let emptyBarcode = 0;
let emptyProductName = 0;
const headers = new Set<string>();
const barcodeSet = new Set<string>();
const duplicateBarcodes = new Set<string>();

try {
  for await (const row of parseCsv(filePath)) {
    totalRows++;

    for (const key of Object.keys(row)) {
      headers.add(key);
    }

    const barcode = row.barcode?.trim();

    if (!barcode) {
      emptyBarcode++;
    } else if (barcodeSet.has(barcode)) {
      duplicateBarcodes.add(barcode);
    } else {
      barcodeSet.add(barcode);
    }

    if (!row.product_name?.trim()) {
      emptyProductName++;
    }
  }

  console.log("\nCSV AUDIT RESULT");
  console.log("================");
  console.log("Total rows:", totalRows);
  console.log("Total columns:", headers.size);
  console.log("Unique barcodes:", barcodeSet.size);
  console.log("Empty barcodes:", emptyBarcode);
  console.log("Duplicate barcodes:", duplicateBarcodes.size);
  console.log("Empty product names:", emptyProductName);

  if (duplicateBarcodes.size > 0) {
    console.log("\nDuplicate barcode samples:");

    console.log([...duplicateBarcodes].slice(0, 20));
  }

  console.log("\nHeaders:");
  console.log([...headers].join(", "));
} catch (error) {
  console.error("CSV audit failed:", error);
  process.exit(1);
}
