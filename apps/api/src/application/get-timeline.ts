import type { UserId } from "../domain/user";
import type { FollowRepository, Page, PostCursor, PostRepository } from "./ports";
import { emptyPage, pagingAfter, type PostView, viewPostPage } from "./post-view";

export const getTimeline = (deps: { follows: FollowRepository; posts: PostRepository }) => {
	return async (input: {
		viewerId: UserId | null;
		cursor: PostCursor | null;
	}): Promise<Page<PostView>> => {
		if (input.viewerId === null) {
			return emptyPage;
		}
		const followeeIds = await deps.follows.findFolloweeIds(input.viewerId);
		const page = await deps.posts.findTopLevelByAuthors(
			[input.viewerId, ...followeeIds],
			input.viewerId,
			pagingAfter(input.cursor),
		);
		return viewPostPage(input.viewerId)(page);
	};
};
