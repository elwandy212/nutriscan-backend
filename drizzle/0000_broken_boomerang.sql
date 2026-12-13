-- Current sql file was generated after introspecting the database
-- If you want to run this migration please uncomment this code before executing migrations
/*
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guest_id" uuid,
	"email" varchar(255),
	"password_hash" text,
	"account_type" varchar(20) NOT NULL,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_guest_id_key" UNIQUE("guest_id"),
	CONSTRAINT "users_email_key" UNIQUE("email"),
	CONSTRAINT "users_account_type_check" CHECK ((account_type)::text = ANY ((ARRAY['guest'::character varying, 'registered'::character varying])::text[])),
	CONSTRAINT "users_status_check" CHECK ((status)::text = ANY ((ARRAY['active'::character varying, 'disabled'::character varying])::text[])),
	CONSTRAINT "users_account_credentials_check" CHECK ((((account_type)::text = 'guest'::text) AND (guest_id IS NOT NULL) AND (email IS NULL) AND (password_hash IS NULL)) OR (((account_type)::text = 'registered'::text) AND (email IS NOT NULL) AND (password_hash IS NOT NULL)))
);
--> statement-breakpoint
CREATE TABLE "auth_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_sessions_token_hash_key" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"barcode" varchar(32) NOT NULL,
	"product_name" text,
	"generic_name" text,
	"quantity" text,
	"serving_size" text,
	"serving_quantity" numeric(12, 4),
	"off_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_barcode_key" UNIQUE("barcode")
);
--> statement-breakpoint
CREATE TABLE "brands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "brands_name_key" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"off_tag" varchar(255),
	"name" text NOT NULL,
	"parent_id" uuid,
	CONSTRAINT "categories_off_tag_key" UNIQUE("off_tag")
);
--> statement-breakpoint
CREATE TABLE "countries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(10) NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "countries_code_key" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "product_nutrition" (
	"product_id" uuid PRIMARY KEY NOT NULL,
	"nutrition_basis" varchar(10) NOT NULL,
	"energy_kcal" numeric(12, 4),
	"energy_kj" numeric(12, 4),
	"fat" numeric(12, 4),
	"saturated_fat" numeric(12, 4),
	"carbohydrates" numeric(12, 4),
	"sugars" numeric(12, 4),
	"fiber" numeric(12, 4),
	"proteins" numeric(12, 4),
	"salt" numeric(12, 4),
	"sodium" numeric(12, 4),
	CONSTRAINT "product_nutrition_basis_check" CHECK ((nutrition_basis)::text = ANY ((ARRAY['100g'::character varying, '100ml'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "product_ingredients" (
	"product_id" uuid PRIMARY KEY NOT NULL,
	"ingredients_text" text,
	"allergens" text,
	"traces" text,
	"ingredients_analysis_tags" jsonb
);
--> statement-breakpoint
CREATE TABLE "product_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"image_type" varchar(30) NOT NULL,
	"image_url" text NOT NULL,
	"image_small_url" text,
	CONSTRAINT "product_images_type_check" CHECK ((image_type)::text = ANY ((ARRAY['front'::character varying, 'ingredients'::character varying, 'nutrition'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "product_off_nutri_scores" (
	"product_id" uuid PRIMARY KEY NOT NULL,
	"score" numeric(12, 4),
	"grade" varchar(5),
	"score_data" jsonb,
	"source_updated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "product_analysis_results" (
	"product_id" uuid PRIMARY KEY NOT NULL,
	"analysis_status" varchar(30) NOT NULL,
	"result_data" jsonb,
	"algorithm_version" varchar(100),
	"calculated_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_analysis_status_check" CHECK ((analysis_status)::text = ANY ((ARRAY['available'::character varying, 'insufficient_data'::character varying, 'pending'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "scan_histories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid,
	"scanned_barcode" varchar(32) NOT NULL,
	"scanned_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_comparison_histories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_a_id" uuid NOT NULL,
	"product_b_id" uuid NOT NULL,
	"compared_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_comparison_histories_distinct_products_check" CHECK (product_a_id <> product_b_id)
);
--> statement-breakpoint
CREATE TABLE "product_brands" (
	"product_id" uuid NOT NULL,
	"brand_id" uuid NOT NULL,
	CONSTRAINT "product_brands_pk" PRIMARY KEY("product_id","brand_id")
);
--> statement-breakpoint
CREATE TABLE "product_categories" (
	"product_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	CONSTRAINT "product_categories_pk" PRIMARY KEY("product_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "product_countries" (
	"product_id" uuid NOT NULL,
	"country_id" uuid NOT NULL,
	"country_type" varchar(30) NOT NULL,
	CONSTRAINT "product_countries_pk" PRIMARY KEY("product_id","country_type","country_id"),
	CONSTRAINT "product_countries_type_check" CHECK ((country_type)::text = ANY ((ARRAY['sale'::character varying, 'origin'::character varying, 'manufacturing'::character varying])::text[]))
);
--> statement-breakpoint
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_user_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_nutrition" ADD CONSTRAINT "product_nutrition_product_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_ingredients" ADD CONSTRAINT "product_ingredients_product_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_product_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_off_nutri_scores" ADD CONSTRAINT "product_off_nutri_scores_product_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_analysis_results" ADD CONSTRAINT "product_analysis_results_product_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scan_histories" ADD CONSTRAINT "scan_histories_user_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scan_histories" ADD CONSTRAINT "scan_histories_product_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_comparison_histories" ADD CONSTRAINT "product_comparison_histories_user_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_comparison_histories" ADD CONSTRAINT "product_comparison_histories_product_a_fk" FOREIGN KEY ("product_a_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_comparison_histories" ADD CONSTRAINT "product_comparison_histories_product_b_fk" FOREIGN KEY ("product_b_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_brands" ADD CONSTRAINT "product_brands_product_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_brands" ADD CONSTRAINT "product_brands_brand_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_category_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_product_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_countries" ADD CONSTRAINT "product_countries_product_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_countries" ADD CONSTRAINT "product_countries_country_fk" FOREIGN KEY ("country_id") REFERENCES "public"."countries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "auth_sessions_user_expires_idx" ON "auth_sessions" USING btree ("user_id" timestamptz_ops,"expires_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "product_images_product_idx" ON "product_images" USING btree ("product_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "scan_histories_product_idx" ON "scan_histories" USING btree ("product_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "scan_histories_user_scanned_idx" ON "scan_histories" USING btree ("user_id" timestamptz_ops,"scanned_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "product_comparison_histories_user_compared_idx" ON "product_comparison_histories" USING btree ("user_id" timestamptz_ops,"compared_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "product_brands_brand_idx" ON "product_brands" USING btree ("brand_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "product_categories_category_idx" ON "product_categories" USING btree ("category_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "product_countries_country_type_idx" ON "product_countries" USING btree ("country_id" uuid_ops,"country_type" uuid_ops);
*/