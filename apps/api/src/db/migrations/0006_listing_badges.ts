import type {Sql} from '../migrate';

export async function up(sql: Sql) {
  await sql.unsafe('ALTER TABLE "listings" ADD COLUMN "badges" text[] DEFAULT \'{}\' NOT NULL;');
}

export async function down(sql: Sql) {
  await sql.unsafe('ALTER TABLE "listings" DROP COLUMN "badges";');
}
