import { type SQL, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

import type { Page } from "../../application/ports";

export const cursorTimestamp = (column: PgColumn): SQL<string> => {
	return sql<string>`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
};

export const toPage = <Row, T, C>(
	rows: Row[],
	limit: number,
	split: (row: Row) => { item: T; cursor: C },
): Page<T, C> => {
	const entries = rows.slice(0, limit).map(split);
	const last = entries.at(-1);
	return {
		items: entries.map((entry) => entry.item),
		nextCursor: rows.length > limit && last !== undefined ? last.cursor : null,
	};
};
