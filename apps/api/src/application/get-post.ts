import { NotFoundError, postNotFoundMessage } from "./errors";
import type { PostRepository } from "./ports";
import type { PostSummary } from "./post-summary";

export const getPost = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: string; postId: string }): Promise<PostSummary> => {
		const post = await deps.posts.findSummaryById(input.postId, input.accountId);
		if (!post) {
			throw new NotFoundError(postNotFoundMessage);
		}
		return post;
	};
};
