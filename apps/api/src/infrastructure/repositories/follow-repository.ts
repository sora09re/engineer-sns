import { and, eq } from "drizzle-orm";

import type { FollowRepository } from "../../application/ports";
import type { Db } from "../db/client";
import { follows } from "../db/schema";
import { write } from "./write";

export const createFollowRepository = (db: Db): FollowRepository => {
	return {
		findFolloweeIds: async (followerId) => {
			const rows = await db
				.select({ followeeId: follows.followeeId })
				.from(follows)
				.where(eq(follows.followerId, followerId));
			return rows.map((row) => row.followeeId);
		},
		add: async ({ followerId, followeeId }) => {
			await write(db, (tx) => {
				return tx.insert(follows).values({ followerId, followeeId }).onConflictDoNothing();
			});
		},
		remove: async ({ followerId, followeeId }) => {
			await db
				.delete(follows)
				.where(and(eq(follows.followerId, followerId), eq(follows.followeeId, followeeId)));
		},
	};
};
