import { isGuid } from "./account";
import type { UserId } from "./user";

export type PostId = string & { readonly __brand: "PostId" };

export const isPostId = (value: unknown): value is PostId => {
	return isGuid(value);
};

export type Post = {
	id: PostId;
	authorId: UserId;
	parentPostId: PostId | null;
	content: string;
	createdAt: Date;
};

export { isValidPostContent } from "@engineer-sns/shared/rules";

export const canDeletePost = (post: Post, userId: UserId) => {
	return post.authorId === userId;
};
