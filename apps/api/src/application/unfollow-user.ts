import type { FollowRepository, UserRepository } from "./ports";
import { requireUser } from "./guards";

export const unfollowUser = (deps: { users: UserRepository; follows: FollowRepository }) => {
	return async (input: { accountId: string; userId: string }): Promise<void> => {
		await requireUser(deps.users, input.userId);
		await deps.follows.remove({ followerId: input.accountId, followeeId: input.userId });
	};
};
