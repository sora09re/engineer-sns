import type { AccountId } from "../domain/account";
import type { UserId, User, ValidUserValues } from "../domain/user";
import type { PostId, Post } from "../domain/post";

export type PostSummary = {
	post: Post;
	author: User;
	likeCount: number;
	isLiked: boolean;
	commentCount: number;
};

export type PostCursor = { createdAt: string; id: PostId };

export type Paging = { cursor: PostCursor | null; limit: number };

export type Page<T> = { items: T[]; nextCursor: PostCursor | null };

export type UserProfileRecord = {
	user: User;
	followerCount: number;
	followeeCount: number;
};

export type FollowRepository = {
	findFollowedIds: (followerId: UserId, targetIds: UserId[]) => Promise<UserId[]>;
	add: (values: { followerId: UserId; followeeId: UserId }) => Promise<void>;
	remove: (values: { followerId: UserId; followeeId: UserId }) => Promise<void>;
};

export type UserRepository = {
	findByAccountId: (accountId: AccountId) => Promise<User | null>;
	findProfile: (userId: UserId) => Promise<UserProfileRecord | null>;
	findFollowersOf: (userId: UserId, limit: number) => Promise<User[]>;
	findFolloweesOf: (userId: UserId, limit: number) => Promise<User[]>;
	search: (keyword: string, limit: number) => Promise<User[]>;
	create: (accountId: AccountId, values: ValidUserValues) => Promise<User>;
	update: (userId: UserId, values: ValidUserValues) => Promise<User>;
};

export type PostRepository = {
	findById: (postId: PostId) => Promise<Post | null>;
	findSummaryById: (postId: PostId, viewerId: UserId | null) => Promise<PostSummary | null>;
	findTimelineFor: (viewerId: UserId, paging: Paging) => Promise<Page<PostSummary>>;
	findCommentsOf: (
		postId: PostId,
		viewerId: UserId | null,
		paging: Paging,
	) => Promise<Page<PostSummary>>;
	findByAuthor: (
		authorId: UserId,
		viewerId: UserId | null,
		paging: Paging,
	) => Promise<Page<PostSummary>>;
	searchTopLevel: (
		keyword: string,
		viewerId: UserId | null,
		paging: Paging,
	) => Promise<Page<PostSummary>>;
	create: (values: {
		authorId: UserId;
		content: string;
		parentPostId?: PostId;
	}) => Promise<PostSummary>;
	delete: (postId: PostId) => Promise<void>;
};

export type LikeRepository = {
	add: (values: { postId: PostId; userId: UserId }) => Promise<void>;
	remove: (values: { postId: PostId; userId: UserId }) => Promise<void>;
};

export type ProfileImageStorage = {
	createUploadTarget: (path: string) => Promise<{ uploadUrl: string; publicUrl: string }>;
	isPublicUrl: (url: string) => boolean;
};

export type AccessTokenVerifier = (token: string) => Promise<{ accountId: AccountId } | null>;
