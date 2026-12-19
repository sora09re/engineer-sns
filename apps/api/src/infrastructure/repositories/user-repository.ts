import { and, asc, eq, gt, ilike, or, sql } from "drizzle-orm";

import type { FollowCursor, Paging, UserRepository } from "../../application/ports";
import { type UserId, userIdOf } from "../../domain/user";
import type { Db } from "../db/client";
import { follows, users } from "../db/schema";
import { escapeLike } from "./escape-like";
import { cursorTimestamp, toPage } from "./page";
import { mapConstraintErrors } from "./constraint-errors";

const outerUserId = sql`${users}.${sql.identifier("id")}`;

const followSides = {
	followers: { listed: follows.followerId, owner: follows.followeeId },
	followees: { listed: follows.followeeId, owner: follows.followerId },
};

const findFollowPage = async (
	db: Db,
	side: (typeof followSides)[keyof typeof followSides],
	ownerId: UserId,
	{ cursor, limit }: Paging<FollowCursor>,
) => {
	const rows = await db
		.select({ user: users, createdAt: cursorTimestamp(follows.createdAt) })
		.from(follows)
		.innerJoin(users, eq(users.id, side.listed))
		.where(
			and(
				eq(side.owner, ownerId),
				cursor === null
					? undefined
					: sql`(${follows.createdAt}, ${users.username}) > (${cursor.createdAt}::timestamptz, ${cursor.username})`,
			),
		)
		.orderBy(asc(follows.createdAt), asc(users.username))
		.limit(limit + 1);
	return toPage(rows, limit, ({ user, createdAt }) => {
		return { item: user, cursor: { createdAt, username: user.username } };
	});
};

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
		findFollowersOf: (userId, paging) => {
			return findFollowPage(db, followSides.followers, userId, paging);
		},
		findFolloweesOf: (userId, paging) => {
			return findFollowPage(db, followSides.followees, userId, paging);
		},
		search: async (keyword, { cursor, limit }) => {
			const pattern = `%${escapeLike(keyword)}%`;
			const rows = await db
				.select()
				.from(users)
				.where(
					and(
						or(
							ilike(users.name, pattern),
							ilike(users.username, pattern),
							ilike(users.bio, pattern),
						),
						cursor === null ? undefined : gt(users.username, cursor.username),
					),
				)
				.orderBy(asc(users.username))
				.limit(limit + 1);
			return toPage(rows, limit, (user) => {
				return { item: user, cursor: { username: user.username } };
			});
		},
		create: async (accountId, values) => {
			const [user] = await mapConstraintErrors(
				db
					.insert(users)
					.values({ ...values, id: userIdOf(accountId) })
					.returning(),
			);
			if (!user) {
				throw new Error(`作成したユーザー（${accountId}）が INSERT ... RETURNING で返りません。`);
			}
			return user;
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
