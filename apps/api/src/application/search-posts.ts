import { Effect } from "effect";

import type { UserId } from "../domain/user";
import type { Page, PostCursor, PostRepository } from "./ports";
import { emptyPage, pagingAfter, type PostView, viewPostPage } from "./post-view";

export const searchPosts = (deps: { posts: PostRepository }) => {
	return (input: {
		viewerId: UserId | null;
		keyword: string;
		cursor: PostCursor | null;
	}): Effect.Effect<Page<PostView>> => {
		if (!input.keyword.trim()) {
			return Effect.succeed(emptyPage);
		}
		return deps.posts
			.searchTopLevel(input.keyword, input.viewerId, pagingAfter(input.cursor))
			.pipe(Effect.map(viewPostPage(input.viewerId)));
	};
};
