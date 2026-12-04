import type { PostRepository } from "./ports";
import type { PostSummary } from "./post-summary";

export const getComments = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: string; postId: string }): Promise<PostSummary[]> => {
		return deps.posts.findCommentsOf(input.postId, input.accountId);
	};
};
