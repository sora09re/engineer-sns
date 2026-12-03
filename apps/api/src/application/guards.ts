import type { Post } from "../domain/post";
import { ForbiddenError, NotFoundError, notRegisteredMessage } from "./errors";
import type { PostRepository, UserRepository } from "./ports";

export const requireLoginUser = async (users: UserRepository, accountId: string) => {
	if (!(await users.exists(accountId))) {
		throw new ForbiddenError(notRegisteredMessage);
	}
};

export const requirePost = async (posts: PostRepository, postId: string): Promise<Post> => {
	const post = await posts.findById(postId);
	if (!post) {
		throw new NotFoundError("投稿が見つかりません。");
	}
	return post;
};

export const requireUser = async (users: UserRepository, userId: string) => {
	if (!(await users.exists(userId))) {
		throw new NotFoundError("ユーザーが見つかりません。");
	}
};
