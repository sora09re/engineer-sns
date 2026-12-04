export type Follow = {
	followerId: string;
	followeeId: string;
};

export const isSelfFollow = (follow: Follow): boolean => {
	return follow.followerId === follow.followeeId;
};
