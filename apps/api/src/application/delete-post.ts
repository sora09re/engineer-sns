import { type PostId, canDeletePost } from "../domain/post";
import type { UserId } from "../domain/user";
import { ForbiddenError, NotFoundError, postNotFoundMessage } from "./errors";
import type { PostRepository } from "./ports";

export const deletePost = (deps: { posts: PostRepository }) => {
	return async (input: { loginUserId: UserId; postId: PostId }): Promise<void> => {
		const post = await deps.posts.findById(input.postId);
		if (!post) {
			throw new NotFoundError(postNotFoundMessage);
		}
		if (!canDeletePost(post, input.loginUserId)) {
			throw new ForbiddenError("この投稿は削除できません。");
		}
		await deps.posts.delete(post.id);
	};
};
