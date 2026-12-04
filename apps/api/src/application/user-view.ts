import type { UserId, User } from "../domain/user";
import { isSelfFollow } from "../domain/follow";
import type { FollowRepository } from "./ports";

export type UserView = {
	user: User;
	isFollowing: boolean;
	canFollow: boolean;
};

export const viewUsers = async (
	deps: { follows: FollowRepository },
	input: { viewerId: UserId | null; users: User[] },
): Promise<UserView[]> => {
	const { viewerId, users } = input;
	if (viewerId === null || users.length === 0) {
		return users.map((user) => {
			return { user, isFollowing: false, canFollow: false };
		});
	}
	const followees = new Set(await deps.follows.findFolloweeIds(viewerId));
	return users.map((user) => {
		return {
			user,
			isFollowing: followees.has(user.id),
			canFollow: !isSelfFollow({ followerId: viewerId, followeeId: user.id }),
		};
	});
};
