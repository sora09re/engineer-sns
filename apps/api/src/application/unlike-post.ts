import type { PostId } from "../domain/post";
import type { UserId } from "../domain/user";
import type { LikeRepository, PostRepository } from "./ports";
import { requirePost } from "./guards";

export const unlikePost = (deps: { likes: LikeRepository; posts: PostRepository }) => {
	return async (input: { accountId: UserId; postId: PostId }): Promise<void> => {
		await requirePost(deps.posts, input.postId);
		await deps.likes.remove({ postId: input.postId, userId: input.accountId });
	};
};
