import { Effect } from "effect";

import type { PostId } from "../domain/post";
import type { UserId } from "../domain/user";
import { NotFoundError, postNotFoundMessage } from "./errors";
import type { PostRepository } from "./ports";
import { type PostView, viewPost } from "./post-view";

export const getPost = (deps: { posts: PostRepository }) => {
	return (input: {
		viewerId: UserId | null;
		postId: PostId;
	}): Effect.Effect<PostView, NotFoundError> => {
		return Effect.gen(function* () {
			const post = yield* deps.posts.findSummaryById(input.postId, input.viewerId);
			if (!post) {
				return yield* new NotFoundError({ message: postNotFoundMessage });
			}
			return viewPost(input.viewerId)(post);
		});
	};
};
