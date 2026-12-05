import { and, eq } from "drizzle-orm";
import { Effect } from "effect";

import { NotFoundError, userNotFoundMessage } from "../../application/errors";
import type { FollowRepository } from "../../application/ports";
import type { Db } from "../db/client";
import { follows } from "../db/schema";
import { write } from "./write";

export const createFollowRepository = (db: Db): FollowRepository => {
	return {
		findFolloweeIds: (followerId) => {
			return Effect.promise(() =>
				db
					.select({ followeeId: follows.followeeId })
					.from(follows)
					.where(eq(follows.followerId, followerId)),
			).pipe(Effect.map((rows) => rows.map((row) => row.followeeId)));
		},
		add: ({ followerId, followeeId }) => {
			return write(
				db,
				(tx) => tx.insert(follows).values({ followerId, followeeId }).onConflictDoNothing(),
				{ follows_followee_id_fkey: () => new NotFoundError({ message: userNotFoundMessage }) },
			).pipe(Effect.asVoid);
		},
		remove: ({ followerId, followeeId }) => {
			return Effect.promise(() =>
				db
					.delete(follows)
					.where(and(eq(follows.followerId, followerId), eq(follows.followeeId, followeeId))),
			).pipe(Effect.asVoid);
		},
	};
};
