import { canDeletePost } from "../domain/post";
import { ForbiddenError } from "./errors";
import { requirePost } from "./guards";
import type { PostRepository } from "./ports";

export const deletePost = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: string; postId: string }): Promise<void> => {
		const post = await requirePost(deps.posts, input.postId);
		if (!canDeletePost(post, input.accountId)) {
			throw new ForbiddenError("この投稿は削除できません。");
		}
		await deps.posts.delete(post.id);
	};
};
