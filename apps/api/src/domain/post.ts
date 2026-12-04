import type { UserId } from "./user";

export type PostId = string & { readonly __brand: "PostId" };

export type Post = {
	id: PostId;
	authorId: UserId;
	parentPostId: PostId | null;
	content: string;
	createdAt: Date;
};

export { isValidPostContent } from "@engineer-sns/shared/rules";

export const canDeletePost = (post: Post, accountId: UserId) => {
	return post.authorId === accountId;
};
