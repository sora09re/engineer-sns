import type { UserId } from "../domain/user";
import { NotFoundError, userNotFoundMessage } from "./errors";
import type { FollowRepository, UserRepository } from "./ports";
import { type UserView, viewUsers } from "./user-view";

export type UserProfile = UserView & {
	followerCount: number;
	followeeCount: number;
};

export const getUserProfile = (deps: { users: UserRepository; follows: FollowRepository }) => {
	return async (input: { viewerId: UserId | null; userId: UserId }): Promise<UserProfile> => {
		const profile = await deps.users.findProfile(input.userId);
		if (!profile) {
			throw new NotFoundError(userNotFoundMessage);
		}
		const [view] = await viewUsers(deps, { viewerId: input.viewerId, users: [profile.user] });
		return { ...view!, followerCount: profile.followerCount, followeeCount: profile.followeeCount };
	};
};
