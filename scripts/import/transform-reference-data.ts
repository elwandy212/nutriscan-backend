import type { CsvRecord } from "./parse-csv";

export interface BrandReference {
  name: string;
}

export interface CategoryReference {
  offTag: string;
  name: string;
}

export interface CountryReference {
  code: string;
  name: string;
}

export interface ProductReferences {
  brands: BrandReference[];
  categories: CategoryReference[];
  countries: CountryReference[];
  warnings: string[];
  skippedCountries: Array<{
    code: string;
    name: string;
  }>;
}

function splitList(value: string | undefined): string[] {
  if (!value?.trim()) return [];

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function uniqueBy<T>(items: T[], getKey: (item: T) => string): T[] {
  const map = new Map<string, T>();

  for (const item of items) {
    const key = getKey(item);

    if (!map.has(key)) {
      map.set(key, item);
    }
  }

  return [...map.values()];
}

function categoryNameFromTag(tag: string): string {
  const slug = tag.includes(":") ? tag.slice(tag.indexOf(":") + 1) : tag;

  return slug
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const NON_COUNTRY_SCOPE_TAGS = new Set([
  "en:world",
  "en:europe",
  "en:south-east-asia",
  "en:international",
  "fr:international",
]);

function isNonCountryScope(tag: string): boolean {
  return NON_COUNTRY_SCOPE_TAGS.has(tag.toLowerCase());
}

function isValidCountryReference(code: string, name: string): boolean {
  const normalizedCode = code.trim();
  const normalizedName = name.trim();

  if (!normalizedCode || !normalizedName) {
    return false;
  }

  // Hanya gunakan country tags berbahasa Inggris.
  if (!normalizedCode.startsWith("en:")) {
    return false;
  }

  // Nama dari countries_en tidak boleh berupa tag.
  if (/^[a-z]{2}:/i.test(normalizedName)) {
    return false;
  }

  // Tolak cakupan global dan wilayah.
  if (isNonCountryScope(normalizedCode)) {
    return false;
  }

  return true;
}

export function transformReferences(row: CsvRecord): ProductReferences {
  const warnings: string[] = [];

  const brands = uniqueBy(
    splitList(row.brands).map((name) => ({
      name,
    })),
    (item) => item.name.toLowerCase(),
  );

  const categories = uniqueBy(
    splitList(row.categories_tags)
      .map((tag) => ({
        offTag: tag,
        name: categoryNameFromTag(tag),
      }))
      .filter((item) => item.offTag.length > 0),
    (item) => item.offTag,
  );

  const countryTags = splitList(row.countries_tags);
  const countryNames = splitList(row.countries_en);

  const countryPairs = countryTags.map((code, index) => ({
    code,
    name: countryNames[index] ?? "",
  }));

  const skippedCountries = countryPairs.filter(
    (item) => !isValidCountryReference(item.code, item.name),
  );

  if (countryTags.length !== countryNames.length) {
    warnings.push(
      `Country tag/name count mismatch: ${countryTags.length}/${countryNames.length}`,
    );
  }

  const countries = uniqueBy(
    countryPairs.filter((item) =>
      isValidCountryReference(item.code, item.name),
    ),
    (item) => item.code,
  );

  return {
    brands,
    categories,
    countries,
    skippedCountries,
    warnings,
  };
}
