import type { UserId } from "./user";

export type Follow = {
	followerId: UserId;
	followeeId: UserId;
};

export const isSelfFollow = (follow: Follow): boolean => {
	return follow.followerId === follow.followeeId;
};
