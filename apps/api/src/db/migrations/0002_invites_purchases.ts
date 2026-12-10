import type {Sql} from '../migrate';

export async function up(sql: Sql) {
  await sql.unsafe(`
    CREATE TYPE "signup_policy" AS ENUM ('open', 'invite');
    CREATE TYPE "purchase_outcome" AS ENUM ('pending', 'completed', 'backed_out', 'dismissed');

    ALTER TABLE "settings"
      ADD COLUMN "signup" "signup_policy" DEFAULT 'open' NOT NULL,
      ADD COLUMN "private" boolean DEFAULT false NOT NULL;
    UPDATE "settings" SET "signup" = CASE WHEN "registration" THEN 'open'::"signup_policy" ELSE 'invite'::"signup_policy" END;
    ALTER TABLE "settings" DROP COLUMN "registration";

    CREATE TABLE "invites" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "code" text NOT NULL,
      "label" text DEFAULT '' NOT NULL,
      "trusted" boolean DEFAULT false NOT NULL,
      "max_uses" integer CHECK ("max_uses" > 0),
      "uses" integer DEFAULT 0 NOT NULL,
      "created_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "revoked_at" timestamp with time zone
    );
    CREATE UNIQUE INDEX "invites_code_idx" ON "invites" ("code");

    ALTER TABLE "users" ADD COLUMN "invite_id" uuid REFERENCES "invites"("id") ON DELETE SET NULL;

    CREATE TABLE "purchases" (
      "id" uuid PRIMARY KEY NOT NULL,
      "listing_id" uuid REFERENCES "listings"("id") ON DELETE SET NULL,
      "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
      "title" text NOT NULL,
      "price_cents" integer NOT NULL,
      "held" boolean DEFAULT false NOT NULL,
      "outcome" "purchase_outcome" DEFAULT 'pending' NOT NULL,
      "note" text DEFAULT '' NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "resolved_at" timestamp with time zone,
      "resolved_by" uuid REFERENCES "users"("id") ON DELETE SET NULL
    );
    CREATE INDEX "purchases_user_idx" ON "purchases" ("user_id", "created_at");
    CREATE INDEX "purchases_outcome_idx" ON "purchases" ("outcome", "created_at");
  `);
}

export async function down(sql: Sql) {
  await sql.unsafe(`
    DROP TABLE "purchases";
    ALTER TABLE "users" DROP COLUMN "invite_id";
    DROP TABLE "invites";
    ALTER TABLE "settings" ADD COLUMN "registration" boolean DEFAULT true NOT NULL;
    UPDATE "settings" SET "registration" = ("signup" = 'open');
    ALTER TABLE "settings" DROP COLUMN "signup", DROP COLUMN "private";
    DROP TYPE "purchase_outcome";
    DROP TYPE "signup_policy";
  `);
}
