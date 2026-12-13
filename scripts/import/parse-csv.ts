import { createReadStream } from "node:fs";
import { parse } from "csv-parse";

export interface CsvRecord {
  [key: string]: string;
}

export async function* parseCsv(filePath: string): AsyncGenerator<CsvRecord> {
  const parser = createReadStream(filePath).pipe(
    parse({
      bom: true,
      columns: true,
      skip_empty_lines: true,
      trim: false,
      relax_quotes: false,
      skip_records_with_error: false,
    }),
  );

  for await (const record of parser) {
    yield record as CsvRecord;
  }
}
