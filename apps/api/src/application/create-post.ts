import { isValidPostContent } from "../domain/post";
import { ValidationError } from "./errors";
import type { PostRepository } from "./ports";
import type { PostSummary } from "./post-summary";

export const createPost = (deps: { posts: PostRepository }) => {
	return async (input: { accountId: string; content: string }): Promise<PostSummary> => {
		if (!isValidPostContent(input.content)) {
			throw new ValidationError("本文を入力してください。");
		}
		return deps.posts.create({
			authorId: input.accountId,
			content: input.content,
		});
	};
};
