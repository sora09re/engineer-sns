import { DrizzleQueryError } from "drizzle-orm";
import { PostgresError } from "postgres";

import {
	ApplicationError,
	alreadyRegisteredMessage,
	postNotFoundMessage,
	usernameTakenMessage,
	userNotFoundMessage,
} from "../../application/errors";

const errorsByConstraint = new Map<string, () => ApplicationError>([
	["users_pkey", () => new ApplicationError("conflict", alreadyRegisteredMessage)],
	["users_username_key", () => new ApplicationError("conflict", usernameTakenMessage)],
	["posts_parent_post_id_fkey", () => new ApplicationError("notFound", postNotFoundMessage)],
	["likes_post_id_fkey", () => new ApplicationError("notFound", postNotFoundMessage)],
	["follows_followee_id_fkey", () => new ApplicationError("notFound", userNotFoundMessage)],
]);

export const handledConstraintNames: readonly string[] = [...errorsByConstraint.keys()];

const toApplicationError = (error: unknown) => {
	const cause = error instanceof DrizzleQueryError ? error.cause : error;
	const toError =
		cause instanceof PostgresError
			? errorsByConstraint.get(cause.constraint_name ?? "")
			: undefined;
	return toError ? toError() : error;
};

export const mapConstraintErrors = async <T>(query: PromiseLike<T>): Promise<T> => {
	try {
		return await query;
	} catch (error) {
		throw toApplicationError(error);
	}
};
