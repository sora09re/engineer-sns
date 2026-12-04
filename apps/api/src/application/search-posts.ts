import type { UserId } from "../domain/user";
import type { PostRepository } from "./ports";
import { type PostView, viewPost } from "./post-view";

export const searchPosts = (deps: { posts: PostRepository }) => {
	return async (input: { viewerId: UserId | null; keyword: string }): Promise<PostView[]> => {
		if (!input.keyword.trim()) {
			return [];
		}
		const posts = await deps.posts.searchTopLevel(input.keyword, input.viewerId);
		return posts.map(viewPost(input.viewerId));
	};
};
