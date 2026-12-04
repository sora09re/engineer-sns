import type { UserId } from "../domain/user";
import type { FollowRepository, PostRepository } from "./ports";
import { type PostView, viewPost } from "./post-view";

export const getTimeline = (deps: { follows: FollowRepository; posts: PostRepository }) => {
	return async (viewerId: UserId | null): Promise<PostView[]> => {
		if (viewerId === null) {
			return [];
		}
		const followeeIds = await deps.follows.findFolloweeIds(viewerId);
		const posts = await deps.posts.findTopLevelByAuthors([viewerId, ...followeeIds], viewerId);
		return posts.map(viewPost(viewerId));
	};
};
