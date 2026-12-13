import { relations } from "drizzle-orm/relations";
import { users, authSessions, categories, products, productNutrition, productIngredients, productImages, productOffNutriScores, productAnalysisResults, scanHistories, productComparisonHistories, productBrands, brands, productCategories, productCountries, countries } from "./schema";

export const authSessionsRelations = relations(authSessions, ({one}) => ({
	user: one(users, {
		fields: [authSessions.userId],
		references: [users.id]
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	authSessions: many(authSessions),
	scanHistories: many(scanHistories),
	productComparisonHistories: many(productComparisonHistories),
}));

export const categoriesRelations = relations(categories, ({one, many}) => ({
	category: one(categories, {
		fields: [categories.parentId],
		references: [categories.id],
		relationName: "categories_parentId_categories_id"
	}),
	categories: many(categories, {
		relationName: "categories_parentId_categories_id"
	}),
	productCategories: many(productCategories),
}));

export const productNutritionRelations = relations(productNutrition, ({one}) => ({
	product: one(products, {
		fields: [productNutrition.productId],
		references: [products.id]
	}),
}));

export const productsRelations = relations(products, ({many}) => ({
	productNutritions: many(productNutrition),
	productIngredients: many(productIngredients),
	productImages: many(productImages),
	productOffNutriScores: many(productOffNutriScores),
	productAnalysisResults: many(productAnalysisResults),
	scanHistories: many(scanHistories),
	productComparisonHistories_productAId: many(productComparisonHistories, {
		relationName: "productComparisonHistories_productAId_products_id"
	}),
	productComparisonHistories_productBId: many(productComparisonHistories, {
		relationName: "productComparisonHistories_productBId_products_id"
	}),
	productBrands: many(productBrands),
	productCategories: many(productCategories),
	productCountries: many(productCountries),
}));

export const productIngredientsRelations = relations(productIngredients, ({one}) => ({
	product: one(products, {
		fields: [productIngredients.productId],
		references: [products.id]
	}),
}));

export const productImagesRelations = relations(productImages, ({one}) => ({
	product: one(products, {
		fields: [productImages.productId],
		references: [products.id]
	}),
}));

export const productOffNutriScoresRelations = relations(productOffNutriScores, ({one}) => ({
	product: one(products, {
		fields: [productOffNutriScores.productId],
		references: [products.id]
	}),
}));

export const productAnalysisResultsRelations = relations(productAnalysisResults, ({one}) => ({
	product: one(products, {
		fields: [productAnalysisResults.productId],
		references: [products.id]
	}),
}));

export const scanHistoriesRelations = relations(scanHistories, ({one}) => ({
	user: one(users, {
		fields: [scanHistories.userId],
		references: [users.id]
	}),
	product: one(products, {
		fields: [scanHistories.productId],
		references: [products.id]
	}),
}));

export const productComparisonHistoriesRelations = relations(productComparisonHistories, ({one}) => ({
	user: one(users, {
		fields: [productComparisonHistories.userId],
		references: [users.id]
	}),
	product_productAId: one(products, {
		fields: [productComparisonHistories.productAId],
		references: [products.id],
		relationName: "productComparisonHistories_productAId_products_id"
	}),
	product_productBId: one(products, {
		fields: [productComparisonHistories.productBId],
		references: [products.id],
		relationName: "productComparisonHistories_productBId_products_id"
	}),
}));

export const productBrandsRelations = relations(productBrands, ({one}) => ({
	product: one(products, {
		fields: [productBrands.productId],
		references: [products.id]
	}),
	brand: one(brands, {
		fields: [productBrands.brandId],
		references: [brands.id]
	}),
}));

export const brandsRelations = relations(brands, ({many}) => ({
	productBrands: many(productBrands),
}));

export const productCategoriesRelations = relations(productCategories, ({one}) => ({
	category: one(categories, {
		fields: [productCategories.categoryId],
		references: [categories.id]
	}),
	product: one(products, {
		fields: [productCategories.productId],
		references: [products.id]
	}),
}));

export const productCountriesRelations = relations(productCountries, ({one}) => ({
	product: one(products, {
		fields: [productCountries.productId],
		references: [products.id]
	}),
	country: one(countries, {
		fields: [productCountries.countryId],
		references: [countries.id]
	}),
}));

export const countriesRelations = relations(countries, ({many}) => ({
	productCountries: many(productCountries),
}));