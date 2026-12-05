import { Effect } from "effect";

import type { UserId } from "../domain/user";
import { isSelfFollow } from "../domain/follow";
import { type NotFoundError, ValidationError } from "./errors";
import type { FollowRepository } from "./ports";

export const followUser = (deps: { follows: FollowRepository }) => {
	return (input: {
		loginUserId: UserId;
		userId: UserId;
	}): Effect.Effect<void, ValidationError | NotFoundError> => {
		const follow = { followerId: input.loginUserId, followeeId: input.userId };
		if (isSelfFollow(follow)) {
			return Effect.fail(new ValidationError({ message: "自分はフォローできません。" }));
		}
		return deps.follows.add(follow);
	};
};
