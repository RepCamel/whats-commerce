import type {Sql} from '../migrate';

export async function up(sql: Sql) {
  await sql.unsafe(`
    CREATE TYPE "reservation_policy" AS ENUM ('off', 'everyone', 'approved');

    ALTER TABLE "settings"
      ADD COLUMN "reservations" "reservation_policy" DEFAULT 'off' NOT NULL,
      ADD COLUMN "hold_minutes" integer DEFAULT 10 NOT NULL CHECK ("hold_minutes" BETWEEN 5 AND 10080);

    ALTER TABLE "users" ADD COLUMN "scopes" text[] DEFAULT '{}' NOT NULL;

    CREATE TABLE "holds" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "listing_id" uuid NOT NULL REFERENCES "listings"("id") ON DELETE CASCADE,
      "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "expires_at" timestamp with time zone NOT NULL,
      "released_at" timestamp with time zone
    );
    CREATE INDEX "holds_listing_idx" ON "holds" ("listing_id", "expires_at");
    CREATE INDEX "holds_user_idx" ON "holds" ("user_id", "expires_at");
  `);
}

export async function down(sql: Sql) {
  await sql.unsafe(`
    DROP TABLE "holds";
    ALTER TABLE "users" DROP COLUMN "scopes";
    ALTER TABLE "settings" DROP COLUMN "reservations", DROP COLUMN "hold_minutes";
    DROP TYPE "reservation_policy";
  `);
}
