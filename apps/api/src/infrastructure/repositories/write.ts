import { DrizzleQueryError } from "drizzle-orm";
import { PgTransaction } from "drizzle-orm/pg-core";
import { Effect } from "effect";
import { PostgresError } from "postgres";

import type { Db } from "../db/client";

const constraintOf = (error: unknown) => {
	const cause = error instanceof DrizzleQueryError ? error.cause : error;
	return cause instanceof PostgresError ? cause.constraint_name : undefined;
};

export const write = <T, E>(
	db: Db,
	query: (tx: Db) => Promise<T>,
	errorsByConstraint: Record<string, () => E>,
): Effect.Effect<T, E> => {
	const inTransaction: boolean = db instanceof PgTransaction;
	return Effect.tryPromise({
		try: () => (inTransaction ? db.transaction(query) : query(db)),
		catch: (error) => error,
	}).pipe(
		Effect.catch((error) => {
			const toError = errorsByConstraint[constraintOf(error) ?? ""];
			return toError ? Effect.fail(toError()) : Effect.die(error);
		}),
	);
};
