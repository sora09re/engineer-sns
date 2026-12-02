import { canFollow } from "../domain/follow";
import { ValidationError } from "./errors";
import type { FollowRepository, UserRepository } from "./ports";
import { requireLoginUser, requireUser } from "./guards";

export const followUser = (deps: { users: UserRepository; follows: FollowRepository }) => {
	return async (input: { accountId: string; userId: string }): Promise<void> => {
		await requireLoginUser(deps.users, input.accountId);
		await requireUser(deps.users, input.userId);
		const follow = { followerId: input.accountId, followeeId: input.userId };
		if (!canFollow(follow)) {
			throw new ValidationError("自分はフォローできません。");
		}
		await deps.follows.add(follow);
	};
};
