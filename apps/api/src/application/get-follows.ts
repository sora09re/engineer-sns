import type { UserId } from "../domain/user";
import type { FollowRepository, UserRepository } from "./ports";
import { type UserView, viewUsers } from "./user-view";

type Deps = { users: UserRepository; follows: FollowRepository };
type Input = { viewerId: UserId | null; userId: UserId };

export const getFollowers = (deps: Deps) => {
	return async (input: Input): Promise<UserView[]> => {
		const users = await deps.users.findFollowersOf(input.userId);
		return viewUsers(deps, { viewerId: input.viewerId, users });
	};
};

export const getFollowees = (deps: Deps) => {
	return async (input: Input): Promise<UserView[]> => {
		const users = await deps.users.findFolloweesOf(input.userId);
		return viewUsers(deps, { viewerId: input.viewerId, users });
	};
};
