import type { UserId } from "../domain/user";
import type { FollowRepository, PostRepository, PostSummary } from "./ports";

export const getTimeline = (deps: { follows: FollowRepository; posts: PostRepository }) => {
	return async (accountId: UserId): Promise<PostSummary[]> => {
		const followeeIds = await deps.follows.findFolloweeIds(accountId);
		return deps.posts.findTopLevelByAuthors([accountId, ...followeeIds], accountId);
	};
};
