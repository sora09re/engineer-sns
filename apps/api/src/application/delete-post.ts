import { Effect } from "effect";

import { type PostId, canDeletePost } from "../domain/post";
import type { UserId } from "../domain/user";
import { ForbiddenError, NotFoundError, postNotFoundMessage } from "./errors";
import type { PostRepository } from "./ports";

export const deletePost = (deps: { posts: PostRepository }) => {
	return (input: {
		loginUserId: UserId;
		postId: PostId;
	}): Effect.Effect<void, NotFoundError | ForbiddenError> => {
		return Effect.gen(function* () {
			const post = yield* deps.posts.findById(input.postId);
			if (!post) {
				return yield* new NotFoundError({ message: postNotFoundMessage });
			}
			if (!canDeletePost(post, input.loginUserId)) {
				return yield* new ForbiddenError({ message: "この投稿は削除できません。" });
			}
			yield* deps.posts.delete(post.id);
		});
	};
};
