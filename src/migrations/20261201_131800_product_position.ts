import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

// Drag-and-drop ordering is replaced by a plain Position number (1 shows first).
// Each brand's products are numbered 1, 2, 3… in the order they had, then the drag column goes.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`products\` ADD \`position\` numeric;`)
  await db.run(sql`CREATE INDEX \`products_position_idx\` ON \`products\` (\`position\`);`)
  await db.run(
    sql`UPDATE \`products\` SET \`position\` = (
      SELECT COUNT(*) FROM \`products\` AS p2
      WHERE p2.\`brand\` = \`products\`.\`brand\`
        AND (p2.\`_order\` < \`products\`.\`_order\` OR (p2.\`_order\` = \`products\`.\`_order\` AND p2.\`id\` <= \`products\`.\`id\`))
    );`,
  )
  await db.run(sql`DROP INDEX IF EXISTS \`products__order_idx\`;`)
  await db.run(sql`ALTER TABLE \`products\` DROP COLUMN \`_order\`;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`products\` ADD \`_order\` text;`)
  await db.run(sql`CREATE INDEX \`products__order_idx\` ON \`products\` (\`_order\`);`)
  await db.run(sql`DROP INDEX \`products_position_idx\`;`)
  await db.run(sql`ALTER TABLE \`products\` DROP COLUMN \`position\`;`)
}
