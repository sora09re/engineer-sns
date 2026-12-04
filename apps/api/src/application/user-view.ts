import type { UserId, User } from "../domain/user";
import { isSelfFollow } from "../domain/follow";
import type { FollowRepository, UserRepository } from "./ports";

export type UserView = {
	user: User;
	isFollowing: boolean;
	canFollow: boolean;
};

type Deps = { users: UserRepository; follows: FollowRepository };

export const viewUsers = async (
	deps: Deps,
	input: { accountId: UserId; users: User[] },
): Promise<UserView[]> => {
	if (input.users.length === 0) {
		return [];
	}
	const [hasUser, followeeIds] = await Promise.all([
		deps.users.exists(input.accountId),
		deps.follows.findFolloweeIds(input.accountId),
	]);
	const followees = new Set(followeeIds);
	return input.users.map((user) => {
		return {
			user,
			isFollowing: followees.has(user.id),
			canFollow: hasUser && !isSelfFollow({ followerId: input.accountId, followeeId: user.id }),
		};
	});
};
