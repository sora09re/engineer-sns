import { Effect } from "effect";

import type { UserId, User } from "../domain/user";
import { isSelfFollow } from "../domain/follow";
import type { FollowRepository } from "./ports";

export type UserView = {
	user: User;
	isFollowing: boolean;
	canFollow: boolean;
};

export const viewUsers = (
	deps: { follows: FollowRepository },
	input: { viewerId: UserId | null; users: User[] },
): Effect.Effect<UserView[]> => {
	const { viewerId, users } = input;
	if (viewerId === null || users.length === 0) {
		return Effect.succeed(
			users.map((user) => {
				return { user, isFollowing: false, canFollow: false };
			}),
		);
	}
	return deps.follows.findFolloweeIds(viewerId).pipe(
		Effect.map((followeeIds) => {
			const followees = new Set(followeeIds);
			return users.map((user) => {
				return {
					user,
					isFollowing: followees.has(user.id),
					canFollow: !isSelfFollow({ followerId: viewerId, followeeId: user.id }),
				};
			});
		}),
	);
};
