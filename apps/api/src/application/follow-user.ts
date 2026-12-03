import { findFollowRefusal } from "../domain/follow";
import { ForbiddenError, notRegisteredMessage, ValidationError } from "./errors";
import type { FollowRepository, UserRepository } from "./ports";
import { requireUser } from "./guards";

export const followUser = (deps: { users: UserRepository; follows: FollowRepository }) => {
	return async (input: { accountId: string; userId: string }): Promise<void> => {
		const follow = { followerId: input.accountId, followeeId: input.userId };
		const refusal = findFollowRefusal(follow, await deps.users.exists(input.accountId));
		if (refusal === "follower-not-registered") {
			throw new ForbiddenError(notRegisteredMessage);
		}
		await requireUser(deps.users, input.userId);
		if (refusal === "self") {
			throw new ValidationError("自分はフォローできません。");
		}
		await deps.follows.add(follow);
	};
};
