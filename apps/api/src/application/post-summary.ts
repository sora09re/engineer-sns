import type { Post } from "../domain/post";
import type { User } from "../domain/user";

export type PostSummary = {
	post: Post;
	author: User;
	likeCount: number;
	isLiked: boolean;
	commentCount: number;
	canDelete: boolean;
};
