import { isValidPostContent } from "../domain/post";
import { ValidationError } from "./errors";
import type { PostRepository } from "./ports";
import { type PostSummary, toPostSummary } from "./post-summary";

export const createPost = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: string; content: string }): Promise<PostSummary> => {
		if (!isValidPostContent(input.content)) {
			throw new ValidationError("本文を入力してください。");
		}
		const post = await deps.posts.create({
			authorId: input.accountId,
			content: input.content,
		});
		return toPostSummary(post, input.accountId);
	};
};
