import type { ProductDetails } from "./product.repository";

export const productMapper = {
  toDetailsResponse(product: ProductDetails) {
    return {
      id: product.id,
      barcode: product.barcode,
      productName: product.productName,
      genericName: product.genericName,
      quantity: product.quantity,
      servingSize: product.servingSize,
      servingQuantity: product.servingQuantity,
      offUrl: product.offUrl,

      brands: product.brands.map(({ brand }) => ({
        id: brand.id,
        name: brand.name,
      })),

      categories: product.categories.map(({ category }) => ({
        id: category.id,
        name: category.name,
        offTag: category.offTag,
        parentId: category.parentId,
      })),

      countries: product.countries.map(({ country, countryType }) => ({
        id: country.id,
        code: country.code,
        name: country.name,
        countryType,
      })),

      nutrition: product.nutrition
        ? {
            nutritionBasis: product.nutrition.nutritionBasis,
            energyKcal: product.nutrition.energyKcal,
            energyKj: product.nutrition.energyKj,
            fat: product.nutrition.fat,
            saturatedFat: product.nutrition.saturatedFat,
            carbohydrates: product.nutrition.carbohydrates,
            sugars: product.nutrition.sugars,
            fiber: product.nutrition.fiber,
            proteins: product.nutrition.proteins,
            salt: product.nutrition.salt,
            sodium: product.nutrition.sodium,
          }
        : null,

      ingredients: product.ingredients
        ? {
            ingredientsText: product.ingredients.ingredientsText,
            allergens: product.ingredients.allergens,
            traces: product.ingredients.traces,
            ingredientsAnalysisTags:
              product.ingredients.ingredientsAnalysisTags,
          }
        : null,

      images: product.images.map((image) => ({
        id: image.id,
        imageType: image.imageType,
        imageUrl: image.imageUrl,
        imageSmallUrl: image.imageSmallUrl,
      })),

      offNutriScore: product.offNutriScore
        ? {
            score: product.offNutriScore.score,
            grade: product.offNutriScore.grade,
            scoreData: product.offNutriScore.scoreData,
            sourceUpdatedAt: product.offNutriScore.sourceUpdatedAt,
          }
        : null,

      analysisResult: product.analysisResult
        ? {
            analysisStatus: product.analysisResult.analysisStatus,
            resultData: product.analysisResult.resultData,
            algorithmVersion: product.analysisResult.algorithmVersion,
            calculatedAt: product.analysisResult.calculatedAt,
            updatedAt: product.analysisResult.updatedAt,
          }
        : null,

      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  },
};
