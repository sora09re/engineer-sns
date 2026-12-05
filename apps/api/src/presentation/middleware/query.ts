import { zValidator } from "@hono/zod-validator";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import type { PostCursor } from "../../application/ports";
import type { PostId } from "../../domain/post";

const separator = "_";

export const encodeCursor = (cursor: PostCursor) => {
	return `${cursor.createdAt}${separator}${cursor.id}`;
};

const cursor = z
	.string()
	.transform((raw) => raw.split(separator))
	.pipe(z.tuple([z.iso.datetime({ precision: 6 }), z.guid()]))
	.transform(([createdAt, id]): PostCursor => ({ createdAt, id: id as PostId }));

const queryOf = <Shape extends z.ZodRawShape>(shape: Shape, invalidMessage: string) => {
	return zValidator("query", z.object(shape), (result) => {
		if (!result.success) {
			throw new HTTPException(422, { message: invalidMessage });
		}
	});
};

const invalidPageMessage = "ページの指定が正しくありません。";

const keyword = z.string().optional();

export const pageQuery = queryOf({ cursor: cursor.optional() }, invalidPageMessage);

export const searchPageQuery = queryOf(
	{ q: keyword, cursor: cursor.optional() },
	invalidPageMessage,
);

export const searchQuery = queryOf({ q: keyword }, "検索の指定が正しくありません。");
