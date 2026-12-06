import { canDeletePost } from "../domain/post";
import type { UserId } from "../domain/user";
import type { Page, Paging, PostCursor, PostSummary } from "./ports";

export type PostView = PostSummary & { canDelete: boolean };

const postPageSize = 20;

export const emptyPage: Page<never, never> = { items: [], nextCursor: null };

export const viewPost = (viewerId: UserId | null) => {
	return (summary: PostSummary): PostView => {
		return {
			...summary,
			canDelete: viewerId !== null && canDeletePost(summary.post, viewerId),
		};
	};
};

export const viewPostsAfter = async (
	input: { viewerId: UserId | null; cursor: PostCursor | null },
	find: (paging: Paging) => Promise<Page<PostSummary>>,
): Promise<Page<PostView>> => {
	const page = await find({ cursor: input.cursor, limit: postPageSize });
	return { items: page.items.map(viewPost(input.viewerId)), nextCursor: page.nextCursor };
};
