import { Effect } from "effect";

import type { UserId } from "../domain/user";
import type { FollowRepository, UserRepository } from "./ports";
import { type UserView, viewUsers } from "./user-view";

export const searchUsers = (deps: { users: UserRepository; follows: FollowRepository }) => {
	return (input: { viewerId: UserId | null; keyword: string }): Effect.Effect<UserView[]> => {
		if (!input.keyword.trim()) {
			return Effect.succeed([]);
		}
		return deps.users
			.search(input.keyword)
			.pipe(Effect.flatMap((users) => viewUsers(deps, { viewerId: input.viewerId, users })));
	};
};
