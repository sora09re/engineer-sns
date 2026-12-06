import { type FollowRelation, followRelation } from "../domain/follow";
import type { User, UserId } from "../domain/user";
import type { FollowRepository, Page, Paging } from "./ports";

export type UserView = {
	user: User;
	relation: FollowRelation | null;
};

export type UserProfile = UserView & {
	followerCount: number;
	followeeCount: number;
};

const userPageSize = 50;

const relationOf = async (
	deps: { follows: FollowRepository },
	viewerId: UserId | null,
	targetIds: UserId[],
) => {
	if (viewerId === null) {
		return () => null;
	}
	const followeeIds = new Set(await deps.follows.findFollowedIds(viewerId, targetIds));
	return (user: User) => {
		return followRelation({ followerId: viewerId, followeeId: user.id }, followeeIds);
	};
};

export const viewUser = async (
	deps: { follows: FollowRepository },
	input: { viewerId: UserId | null; user: User },
): Promise<UserView> => {
	const relation = await relationOf(deps, input.viewerId, [input.user.id]);
	return { user: input.user, relation: relation(input.user) };
};

export const viewUsers = async (
	deps: { follows: FollowRepository },
	input: { viewerId: UserId | null; users: User[] },
): Promise<UserView[]> => {
	if (input.users.length === 0) {
		return [];
	}
	const relation = await relationOf(
		deps,
		input.viewerId,
		input.users.map((user) => user.id),
	);
	return input.users.map((user) => {
		return { user, relation: relation(user) };
	});
};

export const viewUsersAfter = async <C>(
	deps: { follows: FollowRepository },
	input: { viewerId: UserId | null; cursor: C | null },
	find: (paging: Paging<C>) => Promise<Page<User, C>>,
): Promise<Page<UserView, C>> => {
	const page = await find({ cursor: input.cursor, limit: userPageSize });
	return {
		items: await viewUsers(deps, { viewerId: input.viewerId, users: page.items }),
		nextCursor: page.nextCursor,
	};
};
