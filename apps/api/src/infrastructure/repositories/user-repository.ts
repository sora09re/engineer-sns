import { asc, eq, ilike, or, sql } from "drizzle-orm";

import type { UserRepository } from "../../application/ports";
import { userIdOf } from "../../domain/user";
import type { Db } from "../db/client";
import { follows, users } from "../db/schema";
import { escapeLike } from "./escape-like";
import { mapConstraintErrors } from "./constraint-errors";

const outerUserId = sql`${users}.${sql.identifier("id")}`;

const followOrder = [asc(follows.createdAt), asc(users.username)];

export const createUserRepository = (db: Db): UserRepository => {
	return {
		findByAccountId: async (accountId) => {
			const [user] = await db
				.select()
				.from(users)
				.where(eq(users.id, userIdOf(accountId)));
			return user ?? null;
		},
		findProfile: async (userId) => {
			const [row] = await db
				.select({
					user: users,
					followerCount:
						sql<number>`(select count(*) from ${follows} as f where f.followee_id = ${outerUserId})`.mapWith(
							Number,
						),
					followeeCount:
						sql<number>`(select count(*) from ${follows} as f where f.follower_id = ${outerUserId})`.mapWith(
							Number,
						),
				})
				.from(users)
				.where(eq(users.id, userId));
			return row ?? null;
		},
		findFollowersOf: async (userId, limit) => {
			const rows = await db
				.select({ user: users })
				.from(follows)
				.innerJoin(users, eq(users.id, follows.followerId))
				.where(eq(follows.followeeId, userId))
				.orderBy(...followOrder)
				.limit(limit);
			return rows.map((row) => row.user);
		},
		findFolloweesOf: async (userId, limit) => {
			const rows = await db
				.select({ user: users })
				.from(follows)
				.innerJoin(users, eq(users.id, follows.followeeId))
				.where(eq(follows.followerId, userId))
				.orderBy(...followOrder)
				.limit(limit);
			return rows.map((row) => row.user);
		},
		search: async (keyword, limit) => {
			const pattern = `%${escapeLike(keyword)}%`;
			const rows = await db
				.select()
				.from(users)
				.where(
					or(ilike(users.name, pattern), ilike(users.username, pattern), ilike(users.bio, pattern)),
				)
				.orderBy(asc(users.username))
				.limit(limit);
			return rows;
		},
		create: async (accountId, values) => {
			const [user] = await mapConstraintErrors(
				db
					.insert(users)
					.values({ ...values, id: userIdOf(accountId) })
					.returning(),
			);
			return user!;
		},
		update: async (userId, values) => {
			const [row] = await mapConstraintErrors(
				db.update(users).set(values).where(eq(users.id, userId)).returning(),
			);
			if (!row) {
				throw new Error(`ユーザー（${userId}）が見つかりません。`);
			}
			return row;
		},
	};
};
