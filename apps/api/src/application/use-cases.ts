import type { AccountId } from "../domain/account";
import type { UserId, User } from "../domain/user";
import type { PostId } from "../domain/post";
import { createPost } from "./create-post";
import { deletePost } from "./delete-post";
import { followUser } from "./follow-user";
import { getPost } from "./get-post";
import { getTimeline } from "./get-timeline";
import { getUserProfile } from "./get-user-profile";
import { issueProfileImageUpload } from "./issue-profile-image-upload";
import type {
	FollowRepository,
	LikeRepository,
	PostRepository,
	ProfileImageStorage,
	UserRepository,
} from "./ports";
import { type PostView, viewPost } from "./post-view";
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

export const createUseCases = (ports: Ports) => {
	return {
		getTimeline: getTimeline(ports),
		getPost: getPost(ports),
		getComments: async (input: Viewing<{ postId: PostId }>): Promise<PostView[]> => {
			const posts = await ports.posts.findCommentsOf(input.postId, input.viewerId);
			return posts.map(viewPost(input.viewerId));
		},
		getUserPosts: async (input: Viewing<{ userId: UserId }>): Promise<PostView[]> => {
			const posts = await ports.posts.findByAuthor(input.userId, input.viewerId);
			return posts.map(viewPost(input.viewerId));
		},
		searchPosts: searchPosts(ports),
		createPost: createPost(ports),
		deletePost: deletePost(ports),
		likePost: (input: { loginUserId: UserId; postId: PostId }): Promise<void> => {
			return ports.likes.add({ postId: input.postId, userId: input.loginUserId });
		},
		unlikePost: (input: { loginUserId: UserId; postId: PostId }): Promise<void> => {
			return ports.likes.remove({ postId: input.postId, userId: input.loginUserId });
		},
		followUser: followUser(ports),
		unfollowUser: (input: { loginUserId: UserId; userId: UserId }): Promise<void> => {
			return ports.follows.remove({ followerId: input.loginUserId, followeeId: input.userId });
		},
		getFollowers: async (input: Viewing<{ userId: UserId }>): Promise<UserView[]> => {
			const users = await ports.users.findFollowersOf(input.userId);
			return viewUsers(ports, { viewerId: input.viewerId, users });
		},
		getFollowees: async (input: Viewing<{ userId: UserId }>): Promise<UserView[]> => {
			const users = await ports.users.findFolloweesOf(input.userId);
			return viewUsers(ports, { viewerId: input.viewerId, users });
		},
		getLoginUser: (accountId: AccountId): Promise<User | null> => {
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
