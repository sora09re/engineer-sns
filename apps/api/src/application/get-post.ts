import type { PostId } from "../domain/post";
import type { UserId } from "../domain/user";
import { NotFoundError, postNotFoundMessage } from "./errors";
import type { PostRepository, PostSummary } from "./ports";

export const getPost = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: UserId; postId: PostId }): Promise<PostSummary> => {
		const post = await deps.posts.findSummaryById(input.postId, input.accountId);
		if (!post) {
			throw new NotFoundError(postNotFoundMessage);
		}
		return post;
	};
};
