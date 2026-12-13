-- NutriScan PostgreSQL DDL
-- Baseline: 16 tables
-- Target: PostgreSQL 13+
-- Notes:
--   * gen_random_uuid() is available in supported modern PostgreSQL versions.
--   * Run this script against an empty NutriScan database/schema.
--   * Catalog child rows cascade when a product is intentionally deleted.
--   * Product deletion is restricted when referenced by user histories.

BEGIN;

-- =========================================================
-- 1. AUTHENTICATION
-- =========================================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    guest_id UUID UNIQUE,
    email VARCHAR(255) UNIQUE,
    password_hash TEXT,
    account_type VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT users_account_type_check
        CHECK (account_type IN ('guest', 'registered')),
    CONSTRAINT users_status_check
        CHECK (status IN ('active', 'disabled')),
    CONSTRAINT users_account_credentials_check
        CHECK (
            (account_type = 'guest'
                AND guest_id IS NOT NULL
                AND email IS NULL
                AND password_hash IS NULL)
            OR
            (account_type = 'registered'
                AND email IS NOT NULL
                AND password_hash IS NOT NULL)
        )
);

CREATE TABLE auth_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT auth_sessions_user_fk
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE INDEX auth_sessions_user_expires_idx
    ON auth_sessions (user_id, expires_at);


-- =========================================================
-- 2. PRODUCT CATALOG
-- =========================================================

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    barcode VARCHAR(32) NOT NULL UNIQUE,
    product_name TEXT,
    generic_name TEXT,
    quantity TEXT,
    serving_size TEXT,
    serving_quantity NUMERIC(12,4),
    off_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE product_brands (
    product_id UUID NOT NULL,
    brand_id UUID NOT NULL,

    CONSTRAINT product_brands_pk PRIMARY KEY (product_id, brand_id),
    CONSTRAINT product_brands_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE CASCADE,
    CONSTRAINT product_brands_brand_fk
        FOREIGN KEY (brand_id) REFERENCES brands(id)
        ON DELETE CASCADE
);

CREATE INDEX product_brands_brand_idx
    ON product_brands (brand_id);

CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    off_tag VARCHAR(255) UNIQUE,
    name TEXT NOT NULL,
    parent_id UUID,

    CONSTRAINT categories_parent_fk
        FOREIGN KEY (parent_id) REFERENCES categories(id)
        ON DELETE SET NULL
);

CREATE INDEX categories_parent_idx
    ON categories (parent_id);

CREATE TABLE product_categories (
    product_id UUID NOT NULL,
    category_id UUID NOT NULL,

    CONSTRAINT product_categories_pk PRIMARY KEY (product_id, category_id),
    CONSTRAINT product_categories_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE CASCADE,
    CONSTRAINT product_categories_category_fk
        FOREIGN KEY (category_id) REFERENCES categories(id)
        ON DELETE CASCADE
);

CREATE INDEX product_categories_category_idx
    ON product_categories (category_id);

CREATE TABLE countries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(10) NOT NULL UNIQUE,
    name TEXT NOT NULL
);

CREATE TABLE product_countries (
    product_id UUID NOT NULL,
    country_id UUID NOT NULL,
    country_type VARCHAR(30) NOT NULL,

    CONSTRAINT product_countries_pk
        PRIMARY KEY (product_id, country_id, country_type),
    CONSTRAINT product_countries_type_check
        CHECK (country_type IN ('sale', 'origin', 'manufacturing')),
    CONSTRAINT product_countries_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE CASCADE,
    CONSTRAINT product_countries_country_fk
        FOREIGN KEY (country_id) REFERENCES countries(id)
        ON DELETE CASCADE
);

CREATE INDEX product_countries_country_type_idx
    ON product_countries (country_id, country_type);


-- =========================================================
-- 3. NUTRITION & ANALYSIS
-- =========================================================

CREATE TABLE product_nutrition (
    product_id UUID PRIMARY KEY,
    nutrition_basis VARCHAR(10) NOT NULL,
    energy_kcal NUMERIC(12,4),
    energy_kj NUMERIC(12,4),
    fat NUMERIC(12,4),
    saturated_fat NUMERIC(12,4),
    carbohydrates NUMERIC(12,4),
    sugars NUMERIC(12,4),
    fiber NUMERIC(12,4),
    proteins NUMERIC(12,4),
    salt NUMERIC(12,4),
    sodium NUMERIC(12,4),

    CONSTRAINT product_nutrition_basis_check
        CHECK (nutrition_basis IN ('100g', '100ml')),
    CONSTRAINT product_nutrition_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE CASCADE
);

CREATE TABLE product_ingredients (
    product_id UUID PRIMARY KEY,
    ingredients_text TEXT,
    allergens TEXT,
    traces TEXT,
    ingredients_analysis_tags JSONB,

    CONSTRAINT product_ingredients_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE CASCADE
);

CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL,
    image_type VARCHAR(30) NOT NULL,
    image_url TEXT NOT NULL,
    image_small_url TEXT,

    CONSTRAINT product_images_type_check
        CHECK (image_type IN ('front', 'ingredients', 'nutrition')),
    CONSTRAINT product_images_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE CASCADE
);

CREATE INDEX product_images_product_idx
    ON product_images (product_id);

CREATE TABLE product_off_nutri_scores (
    product_id UUID PRIMARY KEY,
    score NUMERIC(12,4),
    grade VARCHAR(5),
    score_data JSONB,
    source_updated_at TIMESTAMPTZ,

    CONSTRAINT product_off_nutri_scores_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE CASCADE
);

CREATE TABLE product_analysis_results (
    product_id UUID PRIMARY KEY,
    analysis_status VARCHAR(30) NOT NULL,
    result_data JSONB,
    algorithm_version VARCHAR(100),
    calculated_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT product_analysis_status_check
        CHECK (analysis_status IN ('available', 'insufficient_data', 'pending')),
    CONSTRAINT product_analysis_results_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE CASCADE
);


-- =========================================================
-- 4. USER ACTIVITY
-- =========================================================

CREATE TABLE scan_histories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    product_id UUID,
    scanned_barcode VARCHAR(32) NOT NULL,
    scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT scan_histories_user_fk
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE,
    -- Deliberately NO ACTION on product deletion: preserve history integrity.
    CONSTRAINT scan_histories_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE RESTRICT
);

CREATE INDEX scan_histories_user_scanned_idx
    ON scan_histories (user_id, scanned_at DESC);

CREATE INDEX scan_histories_product_idx
    ON scan_histories (product_id);

CREATE TABLE product_comparison_histories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    product_a_id UUID NOT NULL,
    product_b_id UUID NOT NULL,
    compared_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT product_comparison_histories_distinct_products_check
        CHECK (product_a_id <> product_b_id),
    CONSTRAINT product_comparison_histories_user_fk
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE,
    -- Deliberately NO ACTION on product deletion: preserve history integrity.
    CONSTRAINT product_comparison_histories_product_a_fk
        FOREIGN KEY (product_a_id) REFERENCES products(id)
        ON DELETE RESTRICT,
    CONSTRAINT product_comparison_histories_product_b_fk
        FOREIGN KEY (product_b_id) REFERENCES products(id)
        ON DELETE RESTRICT
);

CREATE INDEX product_comparison_histories_user_compared_idx
    ON product_comparison_histories (user_id, compared_at DESC);

COMMIT;
