import { and, eq, inArray } from "drizzle-orm";

import type { FollowRepository } from "../../application/ports";
import type { Db } from "../db/client";
import { follows } from "../db/schema";
import { mapConstraintErrors } from "./constraint-errors";

export const createFollowRepository = (db: Db): FollowRepository => {
	return {
		findFollowedIds: async (followerId, targetIds) => {
			if (targetIds.length === 0) {
				return [];
			}
			const rows = await db
				.select({ followeeId: follows.followeeId })
				.from(follows)
				.where(and(eq(follows.followerId, followerId), inArray(follows.followeeId, targetIds)));
			return rows.map((row) => row.followeeId);
		},
		add: async ({ followerId, followeeId }) => {
			await mapConstraintErrors(
				db.insert(follows).values({ followerId, followeeId }).onConflictDoNothing(),
			);
		},
		remove: async ({ followerId, followeeId }) => {
			await db
				.delete(follows)
				.where(and(eq(follows.followerId, followerId), eq(follows.followeeId, followeeId)));
		},
	};
};
