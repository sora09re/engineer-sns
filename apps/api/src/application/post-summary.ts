import { type Post, canDeletePost } from "../domain/post";
import type { User } from "../domain/user";

export type PostRecord = {
	post: Post;
	author: User;
	likeCount: number;
	isLiked: boolean;
	commentCount: number;
};

export type PostSummary = PostRecord & { canDelete: boolean };

export const toPostSummary = (record: PostRecord, accountId: string): PostSummary => {
	return { ...record, canDelete: canDeletePost(record.post, accountId) };
};
