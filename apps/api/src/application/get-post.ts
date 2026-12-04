import { NotFoundError, postNotFoundMessage } from "./errors";
import type { PostRepository, PostSummary } from "./ports";

export const getPost = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: string; postId: string }): Promise<PostSummary> => {
		const post = await deps.posts.findSummaryById(input.postId, input.accountId);
		if (!post) {
			throw new NotFoundError(postNotFoundMessage);
		}
		return post;
	};
};
