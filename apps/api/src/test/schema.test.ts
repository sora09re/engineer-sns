import { is, sql } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { expect, test } from "vite-plus/test";

import * as schema from "../infrastructure/db/schema";
import { withRollback } from "./db";

type Column = { table: string; name: string; type: string; notNull: boolean };

const byTableAndName = (a: Column, b: Column) => {
	return `${a.table}.${a.name}`.localeCompare(`${b.table}.${b.name}`);
};

test("schema.ts の列が、マイグレーションを適用した DB の public の列と一致する", async () => {
	const declared = Object.values(schema)
		.filter((value) => is(value, PgTable))
		.flatMap((table) => {
			const { name, columns } = getTableConfig(table);
			return columns.map((column) => ({
				table: name,
				name: column.name,
				type: column.getSQLType(),
				notNull: column.notNull,
			}));
		});

	await withRollback(async (db) => {
		const actual = await db.execute<Column>(sql`
			select c.table_name as "table", c.column_name as name, c.data_type as type,
				c.is_nullable = 'NO' as "notNull"
			from information_schema.columns c
			join information_schema.tables t using (table_schema, table_name)
			where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
		`);

		expect(declared.toSorted(byTableAndName)).toEqual([...actual].toSorted(byTableAndName));
	});
});
