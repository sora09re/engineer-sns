import type { PostRepository } from "./ports";
import type { PostSummary } from "./post-summary";

export const getUserPosts = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: string; userId: string }): Promise<PostSummary[]> => {
		return deps.posts.findByAuthor(input.userId, input.accountId);
	};
};
