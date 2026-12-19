import type { UserId } from "../domain/user";
import { type PostId, isValidPostContent } from "../domain/post";
import { ApplicationError, emptyPostContentMessage } from "./errors";
import type { PostRepository } from "./ports";
import { type PostView, viewPost } from "./post-view";

export const createPost = (deps: { posts: PostRepository }) => {
	return async (input: {
		loginUserId: UserId;
		content: string;
		parentPostId?: PostId;
	}): Promise<PostView> => {
		if (!isValidPostContent(input.content)) {
			throw new ApplicationError("validation", emptyPostContentMessage);
		}
		const post = await deps.posts.create({
			authorId: input.loginUserId,
			content: input.content,
			parentPostId: input.parentPostId,
		});
		return viewPost(input.loginUserId)(post);
	};
};
