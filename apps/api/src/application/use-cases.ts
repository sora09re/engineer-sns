import { Effect } from "effect";

import type { AccountId } from "../domain/account";
import type { UserId, User } from "../domain/user";
import type { PostId } from "../domain/post";
import { createPost } from "./create-post";
import { deletePost } from "./delete-post";
import type { NotFoundError } from "./errors";
import { followUser } from "./follow-user";
import { getPost } from "./get-post";
import { getTimeline } from "./get-timeline";
import { getUserProfile } from "./get-user-profile";
import { issueProfileImageUpload } from "./issue-profile-image-upload";
import type {
	FollowRepository,
	LikeRepository,
	Page,
	PostCursor,
	PostRepository,
	ProfileImageStorage,
	UserRepository,
} from "./ports";
import { pagingAfter, type PostView, viewPostPage } from "./post-view";
import { registerUser } from "./register-user";
import { searchPosts } from "./search-posts";
import { searchUsers } from "./search-users";
import { updateLoginUser } from "./update-login-user";
import { type UserView, viewUsers } from "./user-view";

export type Ports = {
	follows: FollowRepository;
	likes: LikeRepository;
	posts: PostRepository;
	users: UserRepository;
	storage: ProfileImageStorage;
};

type Viewing<T> = T & { viewerId: UserId | null };

type Paged<T> = Viewing<T> & { cursor: PostCursor | null };

export const createUseCases = (ports: Ports) => {
	return {
		getTimeline: getTimeline(ports),
		getPost: getPost(ports),
		getComments: (input: Paged<{ postId: PostId }>): Effect.Effect<Page<PostView>> => {
			return ports.posts
				.findCommentsOf(input.postId, input.viewerId, pagingAfter(input.cursor))
				.pipe(Effect.map(viewPostPage(input.viewerId)));
		},
		getUserPosts: (input: Paged<{ userId: UserId }>): Effect.Effect<Page<PostView>> => {
			return ports.posts
				.findByAuthor(input.userId, input.viewerId, pagingAfter(input.cursor))
				.pipe(Effect.map(viewPostPage(input.viewerId)));
		},
		searchPosts: searchPosts(ports),
		createPost: createPost(ports),
		deletePost: deletePost(ports),
		likePost: (input: {
			loginUserId: UserId;
			postId: PostId;
		}): Effect.Effect<void, NotFoundError> => {
			return ports.likes.add({ postId: input.postId, userId: input.loginUserId });
		},
		unlikePost: (input: { loginUserId: UserId; postId: PostId }): Effect.Effect<void> => {
			return ports.likes.remove({ postId: input.postId, userId: input.loginUserId });
		},
		followUser: followUser(ports),
		unfollowUser: (input: { loginUserId: UserId; userId: UserId }): Effect.Effect<void> => {
			return ports.follows.remove({ followerId: input.loginUserId, followeeId: input.userId });
		},
		getFollowers: (input: Viewing<{ userId: UserId }>): Effect.Effect<UserView[]> => {
			return ports.users
				.findFollowersOf(input.userId)
				.pipe(Effect.flatMap((users) => viewUsers(ports, { viewerId: input.viewerId, users })));
		},
		getFollowees: (input: Viewing<{ userId: UserId }>): Effect.Effect<UserView[]> => {
			return ports.users
				.findFolloweesOf(input.userId)
				.pipe(Effect.flatMap((users) => viewUsers(ports, { viewerId: input.viewerId, users })));
		},
		getLoginUser: (accountId: AccountId): Effect.Effect<User | null> => {
			return ports.users.findByAccountId(accountId);
		},
		getUserProfile: getUserProfile(ports),
		searchUsers: searchUsers(ports),
		registerUser: registerUser(ports),
		updateLoginUser: updateLoginUser(ports),
		issueProfileImageUpload: issueProfileImageUpload(ports),
	};
};

export type UseCases = ReturnType<typeof createUseCases>;
