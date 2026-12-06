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

export type FollowCursor = { createdAt: string; username: string };

export type UsernameCursor = { username: string };

export type Paging<C = PostCursor> = { cursor: C | null; limit: number };

export type Page<T, C = PostCursor> = { items: T[]; nextCursor: C | null };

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
	findFollowersOf: (
		userId: UserId,
		paging: Paging<FollowCursor>,
	) => Promise<Page<User, FollowCursor>>;
	findFolloweesOf: (
		userId: UserId,
		paging: Paging<FollowCursor>,
	) => Promise<Page<User, FollowCursor>>;
	search: (keyword: string, paging: Paging<UsernameCursor>) => Promise<Page<User, UsernameCursor>>;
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
