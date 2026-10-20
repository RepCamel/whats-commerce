import type {Sql} from '../migrate';

export async function up(sql: Sql) {
  await sql.unsafe(`
    CREATE TYPE "role" AS ENUM ('owner', 'admin', 'customer');
    CREATE TYPE "listing_status" AS ENUM ('available', 'reserved', 'sold', 'hidden');

    CREATE TABLE "settings" (
      "id" integer PRIMARY KEY DEFAULT 1 CHECK ("id" = 1),
      "installed" boolean DEFAULT false NOT NULL,
      "name" text DEFAULT '' NOT NULL,
      "tagline" text DEFAULT '' NOT NULL,
      "whatsapp" text DEFAULT '' NOT NULL,
      "currency" text DEFAULT 'USD' NOT NULL,
      "registration" boolean DEFAULT true NOT NULL,
      "installed_at" timestamp with time zone,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    );
    INSERT INTO "settings" ("id") VALUES (1);

    CREATE TABLE "users" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "username" text NOT NULL,
      "password_hash" text NOT NULL,
      "role" "role" DEFAULT 'customer' NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL
    );
    CREATE UNIQUE INDEX "users_username_lower_idx" ON "users" (lower("username"));

    CREATE TABLE "listings" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "brand" text NOT NULL,
      "model" text NOT NULL,
      "factory" text DEFAULT '' NOT NULL,
      "version" text DEFAULT '' NOT NULL,
      "price_cents" integer NOT NULL CHECK ("price_cents" >= 0),
      "notes" text DEFAULT '' NOT NULL,
      "status" "listing_status" DEFAULT 'available' NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    );
    CREATE INDEX "listings_created_idx" ON "listings" ("created_at");

    CREATE TABLE "photos" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "listing_id" uuid NOT NULL REFERENCES "listings"("id") ON DELETE CASCADE,
      "position" integer DEFAULT 0 NOT NULL,
      "content_type" text NOT NULL,
      "width" integer NOT NULL,
      "height" integer NOT NULL,
      "data" bytea NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL
    );
    CREATE INDEX "photos_listing_idx" ON "photos" ("listing_id", "position");

    CREATE TABLE "saved" (
      "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
      "listing_id" uuid NOT NULL REFERENCES "listings"("id") ON DELETE CASCADE,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      PRIMARY KEY ("user_id", "listing_id")
    );
  `);
}

export async function down(sql: Sql) {
  await sql.unsafe(`
    DROP TABLE "saved", "photos", "listings", "users", "settings";
    DROP TYPE "listing_status";
    DROP TYPE "role";
  `);
}
