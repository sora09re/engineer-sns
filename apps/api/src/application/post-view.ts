import { canDeletePost } from "../domain/post";
import type { UserId } from "../domain/user";
import type { PostSummary } from "./ports";

export type PostView = PostSummary & { canDelete: boolean };

export const viewPost = (viewerId: UserId | null) => {
	return (summary: PostSummary): PostView => {
		return {
			...summary,
			canDelete: viewerId !== null && canDeletePost(summary.post, viewerId),
		};
	};
};
