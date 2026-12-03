import { findFollowRefusal } from "../domain/follow";
import { ValidationError } from "./errors";
import type { FollowRepository, UserRepository } from "./ports";
import { requireUser } from "./guards";

export const followUser = (deps: { users: UserRepository; follows: FollowRepository }) => {
	return async (input: { accountId: string; userId: string }): Promise<void> => {
		const follow = { followerId: input.accountId, followeeId: input.userId };
		await requireUser(deps.users, input.userId);
		if (findFollowRefusal({ ...follow, followerIsRegistered: true }) === "self") {
			throw new ValidationError("自分はフォローできません。");
		}
		await deps.follows.add(follow);
	};
};
