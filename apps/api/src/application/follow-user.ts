import { isSelfFollow } from "../domain/follow";
import { ValidationError } from "./errors";
import type { FollowRepository } from "./ports";

export const followUser = (deps: { follows: FollowRepository }) => {
	return async (input: { accountId: string; userId: string }): Promise<void> => {
		const follow = { followerId: input.accountId, followeeId: input.userId };
		if (isSelfFollow(follow)) {
			throw new ValidationError("自分はフォローできません。");
		}
		await deps.follows.add(follow);
	};
};
