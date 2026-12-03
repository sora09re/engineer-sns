import type { LikeRepository, PostRepository } from "./ports";
import { requirePost } from "./guards";

export const likePost = (deps: { likes: LikeRepository; posts: PostRepository }) => {
	return async (input: { accountId: string; postId: string }): Promise<void> => {
		await requirePost(deps.posts, input.postId);
		await deps.likes.add({ postId: input.postId, userId: input.accountId });
	};
};
