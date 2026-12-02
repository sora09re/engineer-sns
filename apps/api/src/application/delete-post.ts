import { canDeletePost } from "../domain/post";
import { ForbiddenError } from "./errors";
import { requireLoginUser, requirePost } from "./guards";
import type { PostRepository, UserRepository } from "./ports";

export const deletePost = (deps: { users: UserRepository; posts: PostRepository }) => {
	return async (input: { accountId: string; postId: string }): Promise<void> => {
		await requireLoginUser(deps.users, input.accountId);
		const post = await requirePost(deps.posts, input.postId);
		if (!canDeletePost(post, input.accountId)) {
			throw new ForbiddenError("この投稿は削除できません。");
		}
		await deps.posts.delete(post.id);
	};
};
