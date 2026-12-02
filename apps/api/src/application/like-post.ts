import type { LikeRepository, PostRepository, UserRepository } from "./ports";
import { requireLoginUser, requirePost } from "./guards";

export const likePost = (deps: {
	users: UserRepository;
	likes: LikeRepository;
	posts: PostRepository;
}) => {
	return async (input: { accountId: string; postId: string }): Promise<void> => {
		await requireLoginUser(deps.users, input.accountId);
		await requirePost(deps.posts, input.postId);
		await deps.likes.add({ postId: input.postId, userId: input.accountId });
	};
};
