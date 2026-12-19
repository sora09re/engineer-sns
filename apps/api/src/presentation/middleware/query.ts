import { zValidator } from "@hono/zod-validator";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import type { FollowCursor, PostCursor, UsernameCursor } from "../../application/ports";
import { isPostId, type PostId } from "../../domain/post";

const separator = "_";

const splitOnce = (raw: string) => {
	const at = raw.indexOf(separator);
	return at === -1 ? [raw] : [raw.slice(0, at), raw.slice(at + separator.length)];
};

const timestamp = z.iso.datetime({ precision: 6 });

export const encodeCursor = (cursor: PostCursor) => {
	return `${cursor.createdAt}${separator}${cursor.id}`;
};

export const encodeFollowCursor = (cursor: FollowCursor) => {
	return `${cursor.createdAt}${separator}${cursor.username}`;
};

export const encodeUsernameCursor = (cursor: UsernameCursor) => {
	return cursor.username;
};

const postCursor = z
	.string()
	.transform(splitOnce)
	.pipe(z.tuple([timestamp, z.custom<PostId>(isPostId)]))
	.transform(([createdAt, id]): PostCursor => ({ createdAt, id }));

const followCursor = z
	.string()
	.transform(splitOnce)
	.pipe(z.tuple([timestamp, z.string().min(1)]))
	.transform(([createdAt, username]): FollowCursor => ({ createdAt, username }));

const usernameCursor = z
	.string()
	.min(1)
	.transform((username): UsernameCursor => ({ username }));

const optional = <T extends z.ZodType>(schema: T) => {
	return schema.optional().transform((value) => value ?? null);
};

const queryOf = <Shape extends z.ZodRawShape>(shape: Shape, invalidMessage: string) => {
	return zValidator("query", z.object(shape), (result) => {
		if (!result.success) {
			throw new HTTPException(422, { message: invalidMessage });
		}
	});
};

const invalidPageMessage = "ページの指定が正しくありません。";

const keyword = z
	.string()
	.optional()
	.transform((value) => value?.trim() || null);

export const pageQuery = queryOf({ cursor: optional(postCursor) }, invalidPageMessage);

export const searchPageQuery = queryOf(
	{ q: keyword, cursor: optional(postCursor) },
	invalidPageMessage,
);

export const followPageQuery = queryOf({ cursor: optional(followCursor) }, invalidPageMessage);

export const userSearchQuery = queryOf(
	{ q: keyword, cursor: optional(usernameCursor) },
	"検索の指定が正しくありません。",
);
