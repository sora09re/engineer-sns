import type { PostId } from "../domain/post";
import type { UserId } from "../domain/user";
import { NotFoundError, postNotFoundMessage } from "./errors";
import type { PostRepository } from "./ports";
import { type PostView, viewPost } from "./post-view";

export const getPost = (deps: { posts: PostRepository }) => {
	return async (input: { viewerId: UserId | null; postId: PostId }): Promise<PostView> => {
		const post = await deps.posts.findSummaryById(input.postId, input.viewerId);
		if (!post) {
			throw new NotFoundError(postNotFoundMessage);
		}
		return viewPost(input.viewerId)(post);
	};
};
