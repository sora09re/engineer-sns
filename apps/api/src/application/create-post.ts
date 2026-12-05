import { Effect } from "effect";

import type { UserId } from "../domain/user";
import { type PostId, isValidPostContent } from "../domain/post";
import { emptyPostContentMessage, type NotFoundError, ValidationError } from "./errors";
import type { PostRepository } from "./ports";
import { type PostView, viewPost } from "./post-view";

export const createPost = (deps: { posts: PostRepository }) => {
	return (input: {
		loginUserId: UserId;
		content: string;
		parentPostId?: PostId;
	}): Effect.Effect<PostView, ValidationError | NotFoundError> => {
		return Effect.gen(function* () {
			if (!isValidPostContent(input.content)) {
				return yield* new ValidationError({ message: emptyPostContentMessage });
			}
			const post = yield* deps.posts.create({
				authorId: input.loginUserId,
				content: input.content,
				parentPostId: input.parentPostId,
			});
			return viewPost(input.loginUserId)(post);
		});
	};
};
