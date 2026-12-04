import { isValidPostContent } from "../domain/post";
import { emptyPostContentMessage, ValidationError } from "./errors";
import { requirePost } from "./guards";
import type { PostRepository } from "./ports";
import type { PostSummary } from "./post-summary";

export const createPost = (deps: { posts: PostRepository }) => {
	return async (input: {
		accountId: string;
		content: string;
		parentPostId?: string;
	}): Promise<PostSummary> => {
		if (input.parentPostId !== undefined) {
			await requirePost(deps.posts, input.parentPostId);
		}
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
