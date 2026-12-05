import { Effect } from "effect";

import type { UserId } from "../domain/user";
import type { FollowRepository, Page, PostCursor, PostRepository } from "./ports";
import { emptyPage, pagingAfter, type PostView, viewPostPage } from "./post-view";

export const getTimeline = (deps: { follows: FollowRepository; posts: PostRepository }) => {
	return (input: {
		viewerId: UserId | null;
		cursor: PostCursor | null;
	}): Effect.Effect<Page<PostView>> => {
		const { viewerId } = input;
		if (viewerId === null) {
			return Effect.succeed(emptyPage);
		}
		return Effect.gen(function* () {
			const followeeIds = yield* deps.follows.findFolloweeIds(viewerId);
			const page = yield* deps.posts.findTopLevelByAuthors(
				[viewerId, ...followeeIds],
				viewerId,
				pagingAfter(input.cursor),
			);
			return viewPostPage(viewerId)(page);
		});
	};
};
