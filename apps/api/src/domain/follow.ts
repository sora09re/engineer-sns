export type Follow = {
	followerId: string;
	followeeId: string;
};

export type FollowRefusal = "follower-not-registered" | "self";

export const findFollowRefusal = (
	follow: Follow & { followerIsRegistered: boolean },
): FollowRefusal | null => {
	if (!follow.followerIsRegistered) {
		return "follower-not-registered";
	}
	if (follow.followerId === follow.followeeId) {
		return "self";
	}
	return null;
};
