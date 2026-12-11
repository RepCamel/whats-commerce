import type {Sql} from '../migrate';

export async function up(sql: Sql) {
  await sql.unsafe(`
    ALTER TABLE "settings" DROP COLUMN "signup", DROP COLUMN "private";
    DROP TYPE "signup_policy";
  `);
}

export async function down(sql: Sql) {
  await sql.unsafe(`
    CREATE TYPE "signup_policy" AS ENUM ('open', 'invite');
    ALTER TABLE "settings"
      ADD COLUMN "signup" "signup_policy" DEFAULT 'invite' NOT NULL,
      ADD COLUMN "private" boolean DEFAULT true NOT NULL;
  `);
}
