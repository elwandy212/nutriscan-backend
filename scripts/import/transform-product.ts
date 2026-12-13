import type { CsvRecord } from "./parse-csv";

function clean(value: string | undefined): string | null {
  const result = value?.trim();
  return result ? result : null;
}

function splitList(value: string | undefined): string[] {
  if (!value?.trim()) return [];

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseNumber(value: string | undefined): number | null {
  const normalized = clean(value);
  if (normalized === null) return null;

  const parsed = Number(normalized);

  return Number.isFinite(parsed) ? parsed : null;
}

function parsePairedList(
  tagsValue: string | undefined,
  namesValue: string | undefined,
) {
  const tags = splitList(tagsValue);
  const names = splitList(namesValue);

  return tags.map((tag, index) => ({
    tag,
    name: names[index] ?? tag,
  }));
}

export function transformProduct(row: CsvRecord) {
  const nutrients = {
    energyKcal: parseNumber(row.energy_kcal_100g),
    energyKj: parseNumber(row.energy_kj_100g),
    fat: parseNumber(row.fat_100g),
    saturatedFat: parseNumber(row.saturated_fat_100g),
    carbohydrates: parseNumber(row.carbohydrates_100g),
    sugars: parseNumber(row.sugars_100g),
    fiber: parseNumber(row.fiber_100g),
    proteins: parseNumber(row.proteins_100g),
    salt: parseNumber(row.salt_100g),
    sodium: parseNumber(row.sodium_100g),
  };

  const hasNutrition = Object.values(nutrients).some((value) => value !== null);

  const ingredients = {
    ingredientsText: clean(row.ingredients_text),
    allergens: clean(row.allergens),
    traces: clean(row.traces),
    ingredientsAnalysisTags: splitList(row.ingredients_analysis_tags),
  };

  const hasIngredients =
    ingredients.ingredientsText !== null ||
    ingredients.allergens !== null ||
    ingredients.traces !== null ||
    ingredients.ingredientsAnalysisTags.length > 0;

  const images = [
    {
      imageType: "front",
      imageUrl: clean(row.image_url),
      imageSmallUrl: clean(row.image_small_url),
    },
    {
      imageType: "ingredients",
      imageUrl: clean(row.image_ingredients_url),
      imageSmallUrl: null,
    },
    {
      imageType: "nutrition",
      imageUrl: clean(row.image_nutrition_url),
      imageSmallUrl: null,
    },
  ].filter(
    (image): image is typeof image & { imageUrl: string } =>
      image.imageUrl !== null,
  );

  return {
    product: {
      barcode: row.barcode.trim(),
      productName: clean(row.product_name),
      genericName: clean(row.generic_name),
      quantity: clean(row.quantity),
      servingSize: clean(row.serving_size),
      servingQuantity: parseNumber(row.serving_quantity),
      offUrl: clean(row.url),
    },

    brands: splitList(row.brands),

    categories: parsePairedList(row.categories_tags, row.categories),

    countriesForSale: parsePairedList(row.countries_tags, row.countries_en),

    nutrition: hasNutrition
      ? {
          nutritionBasis: "100g" as const,
          ...nutrients,
        }
      : null,

    ingredients: hasIngredients ? ingredients : null,

    images,

    offNutriScore:
      parseNumber(row.nutriscore_score) !== null ||
      clean(row.nutriscore_grade) !== null
        ? {
            score: parseNumber(row.nutriscore_score),
            grade: clean(row.nutriscore_grade),
          }
        : null,
  };
}

export type TransformedProduct = ReturnType<typeof transformProduct>;
