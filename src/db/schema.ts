import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  primaryKey,
  unique,
  uuid,
  varchar,
  text,
  numeric,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow();
const numeric12_4 = (name: string) =>
  numeric(name, { precision: 12, scale: 4 });

// 1. AUTHENTICATION
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    guestId: uuid("guest_id").unique(),
    email: varchar("email", { length: 255 }).unique(),
    passwordHash: text("password_hash"),
    accountType: varchar("account_type", { length: 20 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("active"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check(
      "users_account_type_check",
      sql`${t.accountType} IN ('guest', 'registered')`,
    ),
    check("users_status_check", sql`${t.status} IN ('active', 'disabled')`),
    check(
      "users_account_credentials_check",
      sql`(
    (${t.accountType} = 'guest' AND ${t.guestId} IS NOT NULL AND ${t.email} IS NULL AND ${t.passwordHash} IS NULL)
    OR
    (${t.accountType} = 'registered' AND ${t.email} IS NOT NULL AND ${t.passwordHash} IS NOT NULL)
  )`,
    ),
  ],
);

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true, mode: "date" }),
    createdAt: createdAt(),
  },
  (t) => [index("auth_sessions_user_expires_idx").on(t.userId, t.expiresAt)],
);

// 2. PRODUCT CATALOG
export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  barcode: varchar("barcode", { length: 32 }).notNull().unique(),
  productName: text("product_name"),
  genericName: text("generic_name"),
  quantity: text("quantity"),
  servingSize: text("serving_size"),
  servingQuantity: numeric12_4("serving_quantity"),
  offUrl: text("off_url"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const brands = pgTable("brands", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
});

export const productBrands = pgTable(
  "product_brands",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({
      name: "product_brands_pk",
      columns: [t.productId, t.brandId],
    }),
    index("product_brands_brand_idx").on(t.brandId),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    offTag: varchar("off_tag", { length: 255 }).unique(),
    name: text("name").notNull(),
    parentId: uuid("parent_id").references((): any => categories.id, {
      onDelete: "set null",
    }),
  },
  (t) => [index("categories_parent_idx").on(t.parentId)],
);

export const productCategories = pgTable(
  "product_categories",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({
      name: "product_categories_pk",
      columns: [t.productId, t.categoryId],
    }),
    index("product_categories_category_idx").on(t.categoryId),
  ],
);

export const countries = pgTable("countries", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 100 }).notNull().unique(),
  name: text("name").notNull(),
});

export const productCountries = pgTable(
  "product_countries",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    countryId: uuid("country_id")
      .notNull()
      .references(() => countries.id, { onDelete: "cascade" }),
    countryType: varchar("country_type", { length: 30 }).notNull(),
  },
  (t) => [
    primaryKey({
      name: "product_countries_pk",
      columns: [t.productId, t.countryId, t.countryType],
    }),
    check(
      "product_countries_type_check",
      sql`${t.countryType} IN ('sale', 'origin', 'manufacturing')`,
    ),
    index("product_countries_country_type_idx").on(t.countryId, t.countryType),
  ],
);

// 3. NUTRITION & ANALYSIS
export const productNutrition = pgTable(
  "product_nutrition",
  {
    productId: uuid("product_id")
      .primaryKey()
      .references(() => products.id, { onDelete: "cascade" }),
    nutritionBasis: varchar("nutrition_basis", { length: 10 }).notNull(),
    energyKcal: numeric12_4("energy_kcal"),
    energyKj: numeric12_4("energy_kj"),
    fat: numeric12_4("fat"),
    saturatedFat: numeric12_4("saturated_fat"),
    carbohydrates: numeric12_4("carbohydrates"),
    sugars: numeric12_4("sugars"),
    fiber: numeric12_4("fiber"),
    proteins: numeric12_4("proteins"),
    salt: numeric12_4("salt"),
    sodium: numeric12_4("sodium"),
  },
  (t) => [
    check(
      "product_nutrition_basis_check",
      sql`${t.nutritionBasis} IN ('100g', '100ml')`,
    ),
  ],
);

export const productIngredients = pgTable("product_ingredients", {
  productId: uuid("product_id")
    .primaryKey()
    .references(() => products.id, { onDelete: "cascade" }),
  ingredientsText: text("ingredients_text"),
  allergens: text("allergens"),
  traces: text("traces"),
  ingredientsAnalysisTags: jsonb("ingredients_analysis_tags"),
});

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    imageType: varchar("image_type", { length: 30 }).notNull(),
    imageUrl: text("image_url").notNull(),
    imageSmallUrl: text("image_small_url"),
  },
  (t) => [
    check(
      "product_images_type_check",
      sql`${t.imageType} IN ('front', 'ingredients', 'nutrition')`,
    ),
    index("product_images_product_idx").on(t.productId),
  ],
);

export const productOffNutriScores = pgTable("product_off_nutri_scores", {
  productId: uuid("product_id")
    .primaryKey()
    .references(() => products.id, { onDelete: "cascade" }),
  score: numeric12_4("score"),
  grade: varchar("grade", { length: 30 }),
  scoreData: jsonb("score_data"),
  sourceUpdatedAt: timestamp("source_updated_at", {
    withTimezone: true,
    mode: "date",
  }),
});

export const productAnalysisResults = pgTable(
  "product_analysis_results",
  {
    productId: uuid("product_id")
      .primaryKey()
      .references(() => products.id, { onDelete: "cascade" }),
    analysisStatus: varchar("analysis_status", { length: 30 }).notNull(),
    resultData: jsonb("result_data"),
    algorithmVersion: varchar("algorithm_version", { length: 100 }),
    calculatedAt: timestamp("calculated_at", {
      withTimezone: true,
      mode: "date",
    }),
    updatedAt: updatedAt(),
  },
  (t) => [
    check(
      "product_analysis_status_check",
      sql`${t.analysisStatus} IN ('available', 'insufficient_data', 'pending')`,
    ),
  ],
);

// 4. USER ACTIVITY
export const scanHistories = pgTable(
  "scan_histories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "restrict",
    }),
    scannedBarcode: varchar("scanned_barcode", { length: 32 }).notNull(),
    scannedAt: timestamp("scanned_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("scan_histories_user_scanned_idx").on(t.userId, t.scannedAt.desc()),
    index("scan_histories_product_idx").on(t.productId),
  ],
);

export const productComparisonHistories = pgTable(
  "product_comparison_histories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productAId: uuid("product_a_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    productBId: uuid("product_b_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    comparedAt: timestamp("compared_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "product_comparison_histories_distinct_products_check",
      sql`${t.productAId} <> ${t.productBId}`,
    ),
    index("product_comparison_histories_user_compared_idx").on(
      t.userId,
      t.comparedAt.desc(),
    ),
  ],
);

// Drizzle query relations (these do not create or alter PostgreSQL constraints).
export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(authSessions),
  scans: many(scanHistories),
  comparisons: many(productComparisonHistories),
}));
export const authSessionsRelations = relations(authSessions, ({ one }) => ({
  user: one(users, { fields: [authSessions.userId], references: [users.id] }),
}));
export const productsRelations = relations(products, ({ many, one }) => ({
  brands: many(productBrands),
  categories: many(productCategories),
  countries: many(productCountries),
  nutrition: one(productNutrition),
  ingredients: one(productIngredients),
  images: many(productImages),
  offNutriScore: one(productOffNutriScores),
  analysisResult: one(productAnalysisResults),
  scans: many(scanHistories),
  comparisonsAsA: many(productComparisonHistories, {
    relationName: "comparisonProductA",
  }),
  comparisonsAsB: many(productComparisonHistories, {
    relationName: "comparisonProductB",
  }),
}));
export const brandsRelations = relations(brands, ({ many }) => ({
  products: many(productBrands),
}));
export const productBrandsRelations = relations(productBrands, ({ one }) => ({
  product: one(products, {
    fields: [productBrands.productId],
    references: [products.id],
  }),
  brand: one(brands, {
    fields: [productBrands.brandId],
    references: [brands.id],
  }),
}));
export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: "categoryParent",
  }),
  children: many(categories, { relationName: "categoryParent" }),
  products: many(productCategories),
}));
export const productCategoriesRelations = relations(
  productCategories,
  ({ one }) => ({
    product: one(products, {
      fields: [productCategories.productId],
      references: [products.id],
    }),
    category: one(categories, {
      fields: [productCategories.categoryId],
      references: [categories.id],
    }),
  }),
);
export const countriesRelations = relations(countries, ({ many }) => ({
  products: many(productCountries),
}));
export const productCountriesRelations = relations(
  productCountries,
  ({ one }) => ({
    product: one(products, {
      fields: [productCountries.productId],
      references: [products.id],
    }),
    country: one(countries, {
      fields: [productCountries.countryId],
      references: [countries.id],
    }),
  }),
);
export const productNutritionRelations = relations(
  productNutrition,
  ({ one }) => ({
    product: one(products, {
      fields: [productNutrition.productId],
      references: [products.id],
    }),
  }),
);
export const productIngredientsRelations = relations(
  productIngredients,
  ({ one }) => ({
    product: one(products, {
      fields: [productIngredients.productId],
      references: [products.id],
    }),
  }),
);
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));
export const productOffNutriScoresRelations = relations(
  productOffNutriScores,
  ({ one }) => ({
    product: one(products, {
      fields: [productOffNutriScores.productId],
      references: [products.id],
    }),
  }),
);
export const productAnalysisResultsRelations = relations(
  productAnalysisResults,
  ({ one }) => ({
    product: one(products, {
      fields: [productAnalysisResults.productId],
      references: [products.id],
    }),
  }),
);
export const scanHistoriesRelations = relations(scanHistories, ({ one }) => ({
  user: one(users, { fields: [scanHistories.userId], references: [users.id] }),
  product: one(products, {
    fields: [scanHistories.productId],
    references: [products.id],
  }),
}));
export const productComparisonHistoriesRelations = relations(
  productComparisonHistories,
  ({ one }) => ({
    user: one(users, {
      fields: [productComparisonHistories.userId],
      references: [users.id],
    }),
    productA: one(products, {
      fields: [productComparisonHistories.productAId],
      references: [products.id],
      relationName: "comparisonProductA",
    }),
    productB: one(products, {
      fields: [productComparisonHistories.productBId],
      references: [products.id],
      relationName: "comparisonProductB",
    }),
  }),
);

// Useful inferred types for services and repositories.
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type ProductNutrition = typeof productNutrition.$inferSelect;
export type NewProductNutrition = typeof productNutrition.$inferInsert;
