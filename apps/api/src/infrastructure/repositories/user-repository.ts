import { asc, eq, ilike, or, sql } from "drizzle-orm";
import { Effect } from "effect";

import {
	alreadyRegisteredMessage,
	ConflictError,
	usernameTakenMessage,
} from "../../application/errors";
import type { UserRepository } from "../../application/ports";
import type { AccountId } from "../../domain/account";
import type { UserId } from "../../domain/user";
import type { Db } from "../db/client";
import { follows, users } from "../db/schema";
import { escapeLike } from "./escape-like";
import { write } from "./write";

const userIdOfAccount = (accountId: AccountId) => {
	return accountId as string as UserId;
};

const outerUserId = sql`${users}.${sql.identifier("id")}`;

const followOrder = [asc(follows.createdAt), asc(users.username)];

export const createUserRepository = (db: Db): UserRepository => {
	return {
		findByAccountId: (accountId) => {
			return Effect.promise(async () => {
				const [user] = await db
					.select()
					.from(users)
					.where(eq(users.id, userIdOfAccount(accountId)));
				return user ?? null;
			});
		},
		findProfile: (userId) => {
			return Effect.promise(async () => {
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
				if (!row) {
					return null;
				}
				return {
					user: row.user,
					followerCount: row.followerCount,
					followeeCount: row.followeeCount,
				};
			});
		},
		findFollowersOf: (userId) => {
			return Effect.promise(async () => {
				const rows = await db
					.select({ user: users })
					.from(follows)
					.innerJoin(users, eq(users.id, follows.followerId))
					.where(eq(follows.followeeId, userId))
					.orderBy(...followOrder);
				return rows.map((row) => row.user);
			});
		},
		findFolloweesOf: (userId) => {
			return Effect.promise(async () => {
				const rows = await db
					.select({ user: users })
					.from(follows)
					.innerJoin(users, eq(users.id, follows.followeeId))
					.where(eq(follows.followerId, userId))
					.orderBy(...followOrder);
				return rows.map((row) => row.user);
			});
		},
		search: (keyword) => {
			return Effect.promise(async () => {
				const pattern = `%${escapeLike(keyword)}%`;
				const rows = await db
					.select()
					.from(users)
					.where(
						or(
							ilike(users.name, pattern),
							ilike(users.username, pattern),
							ilike(users.bio, pattern),
						),
					)
					.orderBy(asc(users.username));
				return rows;
			});
		},
		create: (accountId, values) => {
			return write(
				db,
				(tx) =>
					tx
						.insert(users)
						.values({ ...values, id: userIdOfAccount(accountId) })
						.returning(),
				{
					users_pkey: () => new ConflictError({ message: alreadyRegisteredMessage }),
					users_username_key: () => new ConflictError({ message: usernameTakenMessage }),
				},
			).pipe(Effect.map(([user]) => user!));
		},
		update: (userId, values) => {
			return write(
				db,
				(tx) => tx.update(users).set(values).where(eq(users.id, userId)).returning(),
				{ users_username_key: () => new ConflictError({ message: usernameTakenMessage }) },
			).pipe(
				Effect.flatMap(([row]) => {
					return row
						? Effect.succeed(row)
						: Effect.die(new Error(`ユーザー（${userId}）が見つかりません。`));
				}),
			);
		},
	};
};
