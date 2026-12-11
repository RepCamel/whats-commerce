import type {Sql} from '../migrate';

export async function up(sql: Sql) {
  await sql.unsafe('ALTER TABLE "settings" DROP COLUMN "tagline";');
}

export async function down(sql: Sql) {
  await sql.unsafe('ALTER TABLE "settings" ADD COLUMN "tagline" text DEFAULT \'\' NOT NULL;');
}
