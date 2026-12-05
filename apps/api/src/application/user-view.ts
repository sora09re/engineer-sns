import { type FollowRelation, followRelation } from "../domain/follow";
import type { User, UserId } from "../domain/user";
import type { FollowRepository } from "./ports";

export type UserView = {
	user: User;
	relation: FollowRelation | null;
};

const relationOf = async (deps: { follows: FollowRepository }, viewerId: UserId | null) => {
	if (viewerId === null) {
		return () => null;
	}
	const followeeIds = new Set(await deps.follows.findFolloweeIds(viewerId));
	return (user: User) => {
		return followRelation({ followerId: viewerId, followeeId: user.id }, followeeIds);
	};
};

export const viewUser = async (
	deps: { follows: FollowRepository },
	input: { viewerId: UserId | null; user: User },
): Promise<UserView> => {
	const relation = await relationOf(deps, input.viewerId);
	return { user: input.user, relation: relation(input.user) };
};

export const viewUsers = async (
	deps: { follows: FollowRepository },
	input: { viewerId: UserId | null; users: User[] },
): Promise<UserView[]> => {
	if (input.users.length === 0) {
		return [];
	}
	const relation = await relationOf(deps, input.viewerId);
	return input.users.map((user) => {
		return { user, relation: relation(user) };
	});
};
