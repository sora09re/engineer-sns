import type { UserId } from "../domain/user";
import type { PostId, Post } from "../domain/post";
import { NotFoundError, postNotFoundMessage, userNotFoundMessage } from "./errors";
import type { PostRepository, UserRepository } from "./ports";

export const requirePost = async (posts: PostRepository, postId: PostId): Promise<Post> => {
	const post = await posts.findById(postId);
	if (!post) {
		throw new NotFoundError(postNotFoundMessage);
	}
	return post;
};

export const requireUser = async (users: UserRepository, userId: UserId) => {
	if (!(await users.exists(userId))) {
		throw new NotFoundError(userNotFoundMessage);
	}
};
