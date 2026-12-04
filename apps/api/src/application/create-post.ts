import type { UserId } from "../domain/user";
import { type PostId, isValidPostContent } from "../domain/post";
import { emptyPostContentMessage, ValidationError } from "./errors";
import type { PostRepository, PostSummary } from "./ports";

export const createPost = (deps: { posts: PostRepository }) => {
	return async (input: {
		accountId: UserId;
		content: string;
		parentPostId?: PostId;
	}): Promise<PostSummary> => {
		if (!isValidPostContent(input.content)) {
			throw new ValidationError(emptyPostContentMessage);
		}
		return deps.posts.create({
			authorId: input.accountId,
			content: input.content,
			parentPostId: input.parentPostId,
		});
	};
};
