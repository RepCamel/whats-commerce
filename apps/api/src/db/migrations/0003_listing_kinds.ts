import type {Sql} from '../migrate';

export async function up(sql: Sql) {
  await sql.unsafe(`
    CREATE TYPE "listing_kind" AS ENUM ('watch', 'jewelry', 'handbag', 'other');

    ALTER TABLE "listings"
      ADD COLUMN "kind" "listing_kind" DEFAULT 'watch' NOT NULL,
      ADD COLUMN "specs" jsonb DEFAULT '{}'::jsonb NOT NULL;
  `);
}

export async function down(sql: Sql) {
  await sql.unsafe(`
    ALTER TABLE "listings" DROP COLUMN "kind", DROP COLUMN "specs";
    DROP TYPE "listing_kind";
  `);
}
