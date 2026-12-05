import { and, eq } from "drizzle-orm";
import { Effect } from "effect";

import { NotFoundError, postNotFoundMessage } from "../../application/errors";
import type { LikeRepository } from "../../application/ports";
import type { Db } from "../db/client";
import { likes } from "../db/schema";
import { write } from "./write";

export const createLikeRepository = (db: Db): LikeRepository => {
	return {
		add: ({ postId, userId }) => {
			return write(db, (tx) => tx.insert(likes).values({ postId, userId }).onConflictDoNothing(), {
				likes_post_id_fkey: () => new NotFoundError({ message: postNotFoundMessage }),
			}).pipe(Effect.asVoid);
		},
		remove: ({ postId, userId }) => {
			return Effect.promise(() =>
				db.delete(likes).where(and(eq(likes.postId, postId), eq(likes.userId, userId))),
			).pipe(Effect.asVoid);
		},
	};
};
