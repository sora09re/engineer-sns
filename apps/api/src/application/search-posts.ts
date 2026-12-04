import type { PostRepository, PostSummary } from "./ports";

export const searchPosts = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: string; keyword: string }): Promise<PostSummary[]> => {
		if (!input.keyword.trim()) {
			return [];
		}
		return deps.posts.searchTopLevel(input.keyword, input.accountId);
	};
};
