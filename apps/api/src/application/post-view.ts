import { canDeletePost } from "../domain/post";
import type { UserId } from "../domain/user";
import type { Page, Paging, PostCursor, PostSummary } from "./ports";

export type PostView = PostSummary & { canDelete: boolean };

export const postPageSize = 20;

export const pagingAfter = (cursor: PostCursor | null): Paging => {
	return { cursor, limit: postPageSize };
};

export const emptyPage: Page<never> = { items: [], nextCursor: null };

export const viewPost = (viewerId: UserId | null) => {
	return (summary: PostSummary): PostView => {
		return {
			...summary,
			canDelete: viewerId !== null && canDeletePost(summary.post, viewerId),
		};
	};
};

export const viewPostPage = (viewerId: UserId | null) => {
	return (page: Page<PostSummary>): Page<PostView> => {
		return { items: page.items.map(viewPost(viewerId)), nextCursor: page.nextCursor };
	};
};
