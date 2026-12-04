import type { UserId } from "../domain/user";
import { isSelfFollow } from "../domain/follow";
import { ValidationError } from "./errors";
import type { FollowRepository } from "./ports";

export const followUser = (deps: { follows: FollowRepository }) => {
	return async (input: { loginUserId: UserId; userId: UserId }): Promise<void> => {
		const follow = { followerId: input.loginUserId, followeeId: input.userId };
		if (isSelfFollow(follow)) {
			throw new ValidationError("自分はフォローできません。");
		}
		await deps.follows.add(follow);
	};
};
