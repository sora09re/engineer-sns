import { type PostId, canDeletePost } from "../domain/post";
import type { UserId } from "../domain/user";
import { ForbiddenError } from "./errors";
import { requirePost } from "./guards";
import type { PostRepository } from "./ports";

export const deletePost = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: UserId; postId: PostId }): Promise<void> => {
		const post = await requirePost(deps.posts, input.postId);
		if (!canDeletePost(post, input.accountId)) {
			throw new ForbiddenError("この投稿は削除できません。");
		}
		await deps.posts.delete(post.id);
	};
};
