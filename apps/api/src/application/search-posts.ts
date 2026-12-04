import type { UserId } from "../domain/user";
import type { Page, PostCursor, PostRepository } from "./ports";
import { emptyPage, pagingAfter, type PostView, viewPostPage } from "./post-view";

export const searchPosts = (deps: { posts: PostRepository }) => {
	return async (input: {
		viewerId: UserId | null;
		keyword: string;
		cursor: PostCursor | null;
	}): Promise<Page<PostView>> => {
		if (!input.keyword.trim()) {
			return emptyPage;
		}
		const page = await deps.posts.searchTopLevel(
			input.keyword,
			input.viewerId,
			pagingAfter(input.cursor),
		);
		return viewPostPage(input.viewerId)(page);
	};
};
