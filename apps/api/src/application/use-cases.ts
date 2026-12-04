import type { UserId, User } from "../domain/user";
import type { PostId } from "../domain/post";
import { createPost } from "./create-post";
import { deletePost } from "./delete-post";
import { followUser } from "./follow-user";
import { getFollowees, getFollowers } from "./get-follows";
import { getPost } from "./get-post";
import { getTimeline } from "./get-timeline";
import { getUserProfile } from "./get-user-profile";
import { issueProfileImageUpload } from "./issue-profile-image-upload";
import type {
	FollowRepository,
	LikeRepository,
	PostRepository,
	PostSummary,
	ProfileImageStorage,
	UserRepository,
} from "./ports";
import { registerUser } from "./register-user";
import { searchPosts } from "./search-posts";
import { searchUsers } from "./search-users";
import { updateCurrentUser } from "./update-current-user";

export type Ports = {
	follows: FollowRepository;
	likes: LikeRepository;
	posts: PostRepository;
	users: UserRepository;
	storage: ProfileImageStorage;
};

export const createUseCases = (ports: Ports) => {
	return {
		getTimeline: getTimeline(ports),
		getPost: getPost(ports),
		getComments: (input: { accountId: UserId; postId: PostId }): Promise<PostSummary[]> => {
			return ports.posts.findCommentsOf(input.postId, input.accountId);
		},
		getUserPosts: (input: { accountId: UserId; userId: UserId }): Promise<PostSummary[]> => {
			return ports.posts.findByAuthor(input.userId, input.accountId);
		},
		searchPosts: searchPosts(ports),
		createPost: createPost(ports),
		deletePost: deletePost(ports),
		likePost: (input: { accountId: UserId; postId: PostId }): Promise<void> => {
			return ports.likes.add({ postId: input.postId, userId: input.accountId });
		},
		unlikePost: (input: { accountId: UserId; postId: PostId }): Promise<void> => {
			return ports.likes.remove({ postId: input.postId, userId: input.accountId });
		},
		followUser: followUser(ports),
		unfollowUser: (input: { accountId: UserId; userId: UserId }): Promise<void> => {
			return ports.follows.remove({ followerId: input.accountId, followeeId: input.userId });
		},
		getFollowers: getFollowers(ports),
		getFollowees: getFollowees(ports),
		getCurrentUser: (accountId: UserId): Promise<User | null> => {
			return ports.users.findById(accountId);
		},
		getUserProfile: getUserProfile(ports),
		searchUsers: searchUsers(ports),
		registerUser: registerUser(ports),
		updateCurrentUser: updateCurrentUser(ports),
		issueProfileImageUpload: issueProfileImageUpload(ports),
	};
};

export type UseCases = ReturnType<typeof createUseCases>;
