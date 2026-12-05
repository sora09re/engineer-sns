import type { Effect } from "effect";

import type { AccountId } from "../domain/account";
import type { UserId, User, UserValues } from "../domain/user";
import type { PostId, Post } from "../domain/post";
import type { ConflictError, NotFoundError } from "./errors";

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
	findFolloweeIds: (followerId: UserId) => Effect.Effect<UserId[]>;
	add: (values: { followerId: UserId; followeeId: UserId }) => Effect.Effect<void, NotFoundError>;
	remove: (values: { followerId: UserId; followeeId: UserId }) => Effect.Effect<void>;
};

export type UserRepository = {
	findByAccountId: (accountId: AccountId) => Effect.Effect<User | null>;
	findProfile: (userId: UserId) => Effect.Effect<UserProfileRecord | null>;
	findFollowersOf: (userId: UserId) => Effect.Effect<User[]>;
	findFolloweesOf: (userId: UserId) => Effect.Effect<User[]>;
	search: (keyword: string) => Effect.Effect<User[]>;
	create: (accountId: AccountId, values: UserValues) => Effect.Effect<User, ConflictError>;
	update: (userId: UserId, values: UserValues) => Effect.Effect<User, ConflictError>;
};

export type PostRepository = {
	findById: (postId: PostId) => Effect.Effect<Post | null>;
	findSummaryById: (postId: PostId, viewerId: UserId | null) => Effect.Effect<PostSummary | null>;
	findTopLevelByAuthors: (
		authorIds: UserId[],
		viewerId: UserId,
		paging: Paging,
	) => Effect.Effect<Page<PostSummary>>;
	findCommentsOf: (
		postId: PostId,
		viewerId: UserId | null,
		paging: Paging,
	) => Effect.Effect<Page<PostSummary>>;
	findByAuthor: (
		authorId: UserId,
		viewerId: UserId | null,
		paging: Paging,
	) => Effect.Effect<Page<PostSummary>>;
	searchTopLevel: (
		keyword: string,
		viewerId: UserId | null,
		paging: Paging,
	) => Effect.Effect<Page<PostSummary>>;
	create: (values: {
		authorId: UserId;
		content: string;
		parentPostId?: PostId;
	}) => Effect.Effect<PostSummary, NotFoundError>;
	delete: (postId: PostId) => Effect.Effect<void>;
};

export type LikeRepository = {
	add: (values: { postId: PostId; userId: UserId }) => Effect.Effect<void, NotFoundError>;
	remove: (values: { postId: PostId; userId: UserId }) => Effect.Effect<void>;
};

export type ProfileImageStorage = {
	createUploadTarget: (path: string) => Effect.Effect<{ uploadUrl: string; publicUrl: string }>;
	isPublicUrl: (url: string) => boolean;
};

export type AccessTokenVerifier = (token: string) => Promise<{ accountId: AccountId } | null>;
