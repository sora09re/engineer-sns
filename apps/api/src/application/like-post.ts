import type { LikeRepository } from "./ports";

export const likePost = (deps: { likes: LikeRepository }) => {
	return async (input: { accountId: string; postId: string }): Promise<void> => {
		await deps.likes.add({ postId: input.postId, userId: input.accountId });
	};
};
