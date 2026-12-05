import type { UserId } from "./user";

export type Follow = {
	followerId: UserId;
	followeeId: UserId;
};

export type FollowRelation = "self" | "following" | "notFollowing";

export const isSelfFollow = (follow: Follow): boolean => {
	return follow.followerId === follow.followeeId;
};

export const followRelation = (
	follow: Follow,
	followeeIds: ReadonlySet<UserId>,
): FollowRelation => {
	if (isSelfFollow(follow)) {
		return "self";
	}
	return followeeIds.has(follow.followeeId) ? "following" : "notFollowing";
};
