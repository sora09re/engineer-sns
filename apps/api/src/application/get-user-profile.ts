import { Effect } from "effect";

import type { UserId } from "../domain/user";
import { NotFoundError, userNotFoundMessage } from "./errors";
import type { FollowRepository, UserRepository } from "./ports";
import { type UserView, viewUsers } from "./user-view";

export type UserProfile = UserView & {
	followerCount: number;
	followeeCount: number;
};

export const getUserProfile = (deps: { users: UserRepository; follows: FollowRepository }) => {
	return (input: {
		viewerId: UserId | null;
		userId: UserId;
	}): Effect.Effect<UserProfile, NotFoundError> => {
		return Effect.gen(function* () {
			const profile = yield* deps.users.findProfile(input.userId);
			if (!profile) {
				return yield* new NotFoundError({ message: userNotFoundMessage });
			}
			const [view] = yield* viewUsers(deps, { viewerId: input.viewerId, users: [profile.user] });
			return {
				...view!,
				followerCount: profile.followerCount,
				followeeCount: profile.followeeCount,
			};
		});
	};
};
