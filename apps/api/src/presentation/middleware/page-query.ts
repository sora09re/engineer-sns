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

const pageQueryOf = <Shape extends z.ZodRawShape>(shape: Shape) => {
	return zValidator("query", z.object({ ...shape, cursor: cursor.optional() }), (result) => {
		if (!result.success) {
			throw new HTTPException(422, { message: "ページの指定が正しくありません。" });
		}
	});
};

export const pageQuery = pageQueryOf({});

export const searchPageQuery = pageQueryOf({ q: z.string().optional() });
