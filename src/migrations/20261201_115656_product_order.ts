import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

// Products can now be dragged into order in the admin (Payload's `orderable`).
// Existing products keep the order the shop already showed: newest first.
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

// Keys in Payload's fractional-indexing format: 'a' + 1 digit, then 'b' + 2 digits.
function orderKey(i: number): string {
  if (i < 62) return 'a' + DIGITS[i]
  return 'b' + DIGITS[Math.floor(i / 62) % 62] + DIGITS[i % 62]
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`products\` ADD \`_order\` text;`)
  await db.run(sql`CREATE INDEX \`products__order_idx\` ON \`products\` (\`_order\`);`)

  const { rows } = await db.run(
    sql`SELECT \`id\` FROM \`products\` ORDER BY \`created_at\` DESC, \`id\` DESC;`,
  )
  for (const [i, row] of rows.entries()) {
    const id = Number((row as Record<string, unknown>).id)
    await db.run(sql`UPDATE \`products\` SET \`_order\` = ${orderKey(i)} WHERE \`id\` = ${id};`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX \`products__order_idx\`;`)
  await db.run(sql`ALTER TABLE \`products\` DROP COLUMN \`_order\`;`)
}
