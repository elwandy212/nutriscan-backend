import { pgTable, unique, check, uuid, varchar, text, timestamp, index, foreignKey, numeric, jsonb, primaryKey } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const users = pgTable("users", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	guestId: uuid("guest_id"),
	email: varchar({ length: 255 }),
	passwordHash: text("password_hash"),
	accountType: varchar("account_type", { length: 20 }).notNull(),
	status: varchar({ length: 20 }).default('active').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("users_guest_id_key").on(table.guestId),
	unique("users_email_key").on(table.email),
	check("users_account_type_check", sql`(account_type)::text = ANY ((ARRAY['guest'::character varying, 'registered'::character varying])::text[])`),
	check("users_status_check", sql`(status)::text = ANY ((ARRAY['active'::character varying, 'disabled'::character varying])::text[])`),
	check("users_account_credentials_check", sql`(((account_type)::text = 'guest'::text) AND (guest_id IS NOT NULL) AND (email IS NULL) AND (password_hash IS NULL)) OR (((account_type)::text = 'registered'::text) AND (email IS NOT NULL) AND (password_hash IS NOT NULL))`),
]);

export const authSessions = pgTable("auth_sessions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	tokenHash: text("token_hash").notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	revokedAt: timestamp("revoked_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("auth_sessions_user_expires_idx").using("btree", table.userId.asc().nullsLast().op("timestamptz_ops"), table.expiresAt.asc().nullsLast().op("timestamptz_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "auth_sessions_user_fk"
		}).onDelete("cascade"),
	unique("auth_sessions_token_hash_key").on(table.tokenHash),
]);

export const products = pgTable("products", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	barcode: varchar({ length: 32 }).notNull(),
	productName: text("product_name"),
	genericName: text("generic_name"),
	quantity: text(),
	servingSize: text("serving_size"),
	servingQuantity: numeric("serving_quantity", { precision: 12, scale:  4 }),
	offUrl: text("off_url"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("products_barcode_key").on(table.barcode),
]);

export const brands = pgTable("brands", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: text().notNull(),
}, (table) => [
	unique("brands_name_key").on(table.name),
]);

export const categories = pgTable("categories", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	offTag: varchar("off_tag", { length: 255 }),
	name: text().notNull(),
	parentId: uuid("parent_id"),
}, (table) => [
	index("categories_parent_idx").using("btree", table.parentId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.parentId],
			foreignColumns: [table.id],
			name: "categories_parent_fk"
		}).onDelete("set null"),
	unique("categories_off_tag_key").on(table.offTag),
]);

export const countries = pgTable("countries", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: varchar({ length: 100 }).notNull(),
	name: text().notNull(),
}, (table) => [
	unique("countries_code_key").on(table.code),
]);

export const productNutrition = pgTable("product_nutrition", {
	productId: uuid("product_id").primaryKey().notNull(),
	nutritionBasis: varchar("nutrition_basis", { length: 10 }).notNull(),
	energyKcal: numeric("energy_kcal", { precision: 12, scale:  4 }),
	energyKj: numeric("energy_kj", { precision: 12, scale:  4 }),
	fat: numeric({ precision: 12, scale:  4 }),
	saturatedFat: numeric("saturated_fat", { precision: 12, scale:  4 }),
	carbohydrates: numeric({ precision: 12, scale:  4 }),
	sugars: numeric({ precision: 12, scale:  4 }),
	fiber: numeric({ precision: 12, scale:  4 }),
	proteins: numeric({ precision: 12, scale:  4 }),
	salt: numeric({ precision: 12, scale:  4 }),
	sodium: numeric({ precision: 12, scale:  4 }),
}, (table) => [
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_nutrition_product_fk"
		}).onDelete("cascade"),
	check("product_nutrition_basis_check", sql`(nutrition_basis)::text = ANY ((ARRAY['100g'::character varying, '100ml'::character varying])::text[])`),
]);

export const productIngredients = pgTable("product_ingredients", {
	productId: uuid("product_id").primaryKey().notNull(),
	ingredientsText: text("ingredients_text"),
	allergens: text(),
	traces: text(),
	ingredientsAnalysisTags: jsonb("ingredients_analysis_tags"),
}, (table) => [
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_ingredients_product_fk"
		}).onDelete("cascade"),
]);

export const productImages = pgTable("product_images", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	productId: uuid("product_id").notNull(),
	imageType: varchar("image_type", { length: 30 }).notNull(),
	imageUrl: text("image_url").notNull(),
	imageSmallUrl: text("image_small_url"),
}, (table) => [
	index("product_images_product_idx").using("btree", table.productId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_images_product_fk"
		}).onDelete("cascade"),
	check("product_images_type_check", sql`(image_type)::text = ANY ((ARRAY['front'::character varying, 'ingredients'::character varying, 'nutrition'::character varying])::text[])`),
]);

export const productOffNutriScores = pgTable("product_off_nutri_scores", {
	productId: uuid("product_id").primaryKey().notNull(),
	score: numeric({ precision: 12, scale:  4 }),
	grade: varchar({ length: 30 }),
	scoreData: jsonb("score_data"),
	sourceUpdatedAt: timestamp("source_updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_off_nutri_scores_product_fk"
		}).onDelete("cascade"),
]);

export const productAnalysisResults = pgTable("product_analysis_results", {
	productId: uuid("product_id").primaryKey().notNull(),
	analysisStatus: varchar("analysis_status", { length: 30 }).notNull(),
	resultData: jsonb("result_data"),
	algorithmVersion: varchar("algorithm_version", { length: 100 }),
	calculatedAt: timestamp("calculated_at", { withTimezone: true, mode: 'string' }),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_analysis_results_product_fk"
		}).onDelete("cascade"),
	check("product_analysis_status_check", sql`(analysis_status)::text = ANY ((ARRAY['available'::character varying, 'insufficient_data'::character varying, 'pending'::character varying])::text[])`),
]);

export const scanHistories = pgTable("scan_histories", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	productId: uuid("product_id"),
	scannedBarcode: varchar("scanned_barcode", { length: 32 }).notNull(),
	scannedAt: timestamp("scanned_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("scan_histories_product_idx").using("btree", table.productId.asc().nullsLast().op("uuid_ops")),
	index("scan_histories_user_scanned_idx").using("btree", table.userId.asc().nullsLast().op("timestamptz_ops"), table.scannedAt.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "scan_histories_user_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "scan_histories_product_fk"
		}).onDelete("restrict"),
]);

export const productComparisonHistories = pgTable("product_comparison_histories", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	productAId: uuid("product_a_id").notNull(),
	productBId: uuid("product_b_id").notNull(),
	comparedAt: timestamp("compared_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("product_comparison_histories_user_compared_idx").using("btree", table.userId.asc().nullsLast().op("timestamptz_ops"), table.comparedAt.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "product_comparison_histories_user_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productAId],
			foreignColumns: [products.id],
			name: "product_comparison_histories_product_a_fk"
		}).onDelete("restrict"),
	foreignKey({
			columns: [table.productBId],
			foreignColumns: [products.id],
			name: "product_comparison_histories_product_b_fk"
		}).onDelete("restrict"),
	check("product_comparison_histories_distinct_products_check", sql`product_a_id <> product_b_id`),
]);

export const productBrands = pgTable("product_brands", {
	productId: uuid("product_id").notNull(),
	brandId: uuid("brand_id").notNull(),
}, (table) => [
	index("product_brands_brand_idx").using("btree", table.brandId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_brands_product_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.brandId],
			foreignColumns: [brands.id],
			name: "product_brands_brand_fk"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.productId, table.brandId], name: "product_brands_pk"}),
]);

export const productCategories = pgTable("product_categories", {
	productId: uuid("product_id").notNull(),
	categoryId: uuid("category_id").notNull(),
}, (table) => [
	index("product_categories_category_idx").using("btree", table.categoryId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.categoryId],
			foreignColumns: [categories.id],
			name: "product_categories_category_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_categories_product_fk"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.productId, table.categoryId], name: "product_categories_pk"}),
]);

export const productCountries = pgTable("product_countries", {
	productId: uuid("product_id").notNull(),
	countryId: uuid("country_id").notNull(),
	countryType: varchar("country_type", { length: 30 }).notNull(),
}, (table) => [
	index("product_countries_country_type_idx").using("btree", table.countryId.asc().nullsLast().op("uuid_ops"), table.countryType.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_countries_product_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.countryId],
			foreignColumns: [countries.id],
			name: "product_countries_country_fk"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.productId, table.countryType, table.countryId], name: "product_countries_pk"}),
	check("product_countries_type_check", sql`(country_type)::text = ANY ((ARRAY['sale'::character varying, 'origin'::character varying, 'manufacturing'::character varying])::text[])`),
]);
