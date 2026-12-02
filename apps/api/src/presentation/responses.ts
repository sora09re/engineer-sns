import type { PostSummary } from "../application/post-summary";
import type { UserProfile } from "../application/user-profile";
import type { UserView } from "../application/user-view";
import type { User } from "../domain/user";

export const toUserResponse = (user: User) => {
	return {
		id: user.id,
		bio: user.bio,
		created_at: user.createdAt.toISOString(),
		location: user.location,
		name: user.name,
		profile_image_url: user.profileImageUrl,
		updated_at: user.updatedAt.toISOString(),
		username: user.username,
		website: user.website,
	};
};

export const toLoginUserResponse = (user: User) => {
	return { ...toUserResponse(user), email: user.email };
};

export const toPostResponse = (summary: PostSummary) => {
	const { post, author } = summary;
	return {
		id: post.id,
		can_delete: summary.canDelete,
		comment_count: summary.commentCount,
		content: post.content,
		created_at: post.createdAt.toISOString(),
		is_liked: summary.isLiked,
		like_count: summary.likeCount,
		parent_post_id: post.parentPostId,
		user_id: post.authorId,
		users: toUserResponse(author),
	};
};

export const toUserViewResponse = (view: UserView) => {
	return {
		...toUserResponse(view.user),
		can_follow: view.canFollow,
		is_following: view.isFollowing,
	};
};

export const toProfileResponse = (profile: UserProfile) => {
	return {
		...toUserViewResponse(profile),
		follower_count: profile.followerCount,
		followee_count: profile.followeeCount,
	};
};

export type PostResponse = ReturnType<typeof toPostResponse>;

export type UserViewResponse = ReturnType<typeof toUserViewResponse>;

export type ProfileResponse = ReturnType<typeof toProfileResponse>;

export type LoginUserResponse = ReturnType<typeof toLoginUserResponse>;
