import { DrizzleQueryError } from "drizzle-orm";
import { PostgresError } from "postgres";

import {
	type ApplicationError,
	alreadyRegisteredMessage,
	ConflictError,
	ForbiddenError,
	NotFoundError,
	notRegisteredMessage,
	postNotFoundMessage,
	usernameTakenMessage,
	userNotFoundMessage,
} from "../../application/errors";
import type { Db } from "../db/client";

const errorsByConstraint: Record<string, () => ApplicationError> = {
	users_pkey: () => new ConflictError(alreadyRegisteredMessage),
	users_username_key: () => new ConflictError(usernameTakenMessage),
	posts_parent_post_id_fkey: () => new NotFoundError(postNotFoundMessage),
	likes_post_id_fkey: () => new NotFoundError(postNotFoundMessage),
	follows_followee_id_fkey: () => new NotFoundError(userNotFoundMessage),
	posts_user_id_fkey: () => new ForbiddenError(notRegisteredMessage),
	likes_user_id_fkey: () => new ForbiddenError(notRegisteredMessage),
	follows_follower_id_fkey: () => new ForbiddenError(notRegisteredMessage),
};

const toApplicationError = (error: unknown) => {
	const cause = error instanceof DrizzleQueryError ? error.cause : error;
	const toError =
		cause instanceof PostgresError ? errorsByConstraint[cause.constraint_name ?? ""] : undefined;
	return toError ? toError() : error;
};

export const write = async <T>(db: Db, query: (tx: Db) => Promise<T>): Promise<T> => {
	try {
		return await db.transaction(query);
	} catch (error) {
		throw toApplicationError(error);
	}
};
