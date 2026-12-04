import type { UserId, User, UserValues } from "../domain/user";
import type { PostId, Post } from "../domain/post";

export type PostSummary = {
	post: Post;
	author: User;
	likeCount: number;
	isLiked: boolean;
	commentCount: number;
	canDelete: boolean;
};

export type UserProfileRecord = {
	user: User;
	followerCount: number;
	followeeCount: number;
};

export type FollowRepository = {
	findFolloweeIds: (followerId: UserId) => Promise<UserId[]>;
	add: (values: { followerId: UserId; followeeId: UserId }) => Promise<void>;
	remove: (values: { followerId: UserId; followeeId: UserId }) => Promise<void>;
};

export type UserRepository = {
	exists: (userId: UserId) => Promise<boolean>;
	findById: (userId: UserId) => Promise<User | null>;
	findProfile: (userId: UserId) => Promise<UserProfileRecord | null>;
	findFollowersOf: (userId: UserId) => Promise<User[]>;
	findFolloweesOf: (userId: UserId) => Promise<User[]>;
	search: (keyword: string) => Promise<User[]>;
	create: (values: UserValues & { id: UserId }) => Promise<User>;
	update: (userId: UserId, values: Partial<UserValues>) => Promise<User>;
};

export type PostRepository = {
	findById: (postId: PostId) => Promise<Post | null>;
	findSummaryById: (postId: PostId, viewerId: UserId) => Promise<PostSummary | null>;
	findTopLevelByAuthors: (authorIds: UserId[], viewerId: UserId) => Promise<PostSummary[]>;
	findCommentsOf: (postId: PostId, viewerId: UserId) => Promise<PostSummary[]>;
	findByAuthor: (authorId: UserId, viewerId: UserId) => Promise<PostSummary[]>;
	searchTopLevel: (keyword: string, viewerId: UserId) => Promise<PostSummary[]>;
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

export type AccessTokenVerifier = (token: string) => Promise<{ accountId: UserId } | null>;
