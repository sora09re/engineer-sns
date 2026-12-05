import type { AccountId } from "../domain/account";
import { isSelfFollow } from "../domain/follow";
import type { PostId } from "../domain/post";
import type { User, UserId, UserValues } from "../domain/user";
import { createPost } from "./create-post";
import { deletePost } from "./delete-post";
import { NotFoundError, postNotFoundMessage, ValidationError } from "./errors";
import { getUserProfile } from "./get-user-profile";
import { issueProfileImageUpload } from "./issue-profile-image-upload";
import { parseUserValues } from "./parse-user-values";
import type {
	FollowRepository,
	LikeRepository,
	Page,
	PostCursor,
	PostRepository,
	ProfileImageStorage,
	UserRepository,
} from "./ports";
import { emptyPage, type PostView, viewPost, viewPostsAfter } from "./post-view";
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

type Acting<T> = T & { loginUserId: UserId };

export const createUseCases = (ports: Ports) => {
	return {
		getTimeline: async (input: Paged<{}>): Promise<Page<PostView>> => {
			const { viewerId } = input;
			if (viewerId === null) {
				return emptyPage;
			}
			const followeeIds = await ports.follows.findFolloweeIds(viewerId);
			return viewPostsAfter(input, (paging) => {
				return ports.posts.findTopLevelByAuthors([viewerId, ...followeeIds], viewerId, paging);
			});
		},
		getPost: async (input: Viewing<{ postId: PostId }>): Promise<PostView> => {
			const post = await ports.posts.findSummaryById(input.postId, input.viewerId);
			if (!post) {
				throw new NotFoundError(postNotFoundMessage);
			}
			return viewPost(input.viewerId)(post);
		},
		getComments: (input: Paged<{ postId: PostId }>): Promise<Page<PostView>> => {
			return viewPostsAfter(input, (paging) => {
				return ports.posts.findCommentsOf(input.postId, input.viewerId, paging);
			});
		},
		getUserPosts: (input: Paged<{ userId: UserId }>): Promise<Page<PostView>> => {
			return viewPostsAfter(input, (paging) => {
				return ports.posts.findByAuthor(input.userId, input.viewerId, paging);
			});
		},
		searchPosts: async (input: Paged<{ keyword: string }>): Promise<Page<PostView>> => {
			if (!input.keyword.trim()) {
				return emptyPage;
			}
			return viewPostsAfter(input, (paging) => {
				return ports.posts.searchTopLevel(input.keyword, input.viewerId, paging);
			});
		},
		createPost: createPost(ports),
		deletePost: deletePost(ports),
		likePost: (input: Acting<{ postId: PostId }>): Promise<void> => {
			return ports.likes.add({ postId: input.postId, userId: input.loginUserId });
		},
		unlikePost: (input: Acting<{ postId: PostId }>): Promise<void> => {
			return ports.likes.remove({ postId: input.postId, userId: input.loginUserId });
		},
		followUser: async (input: Acting<{ userId: UserId }>): Promise<void> => {
			const follow = { followerId: input.loginUserId, followeeId: input.userId };
			if (isSelfFollow(follow)) {
				throw new ValidationError("自分はフォローできません。");
			}
			await ports.follows.add(follow);
		},
		unfollowUser: (input: Acting<{ userId: UserId }>): Promise<void> => {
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
		searchUsers: async (input: Viewing<{ keyword: string }>): Promise<UserView[]> => {
			if (!input.keyword.trim()) {
				return [];
			}
			const users = await ports.users.search(input.keyword);
			return viewUsers(ports, { viewerId: input.viewerId, users });
		},
		getLoginUser: (accountId: AccountId): Promise<User | null> => {
			return ports.users.findByAccountId(accountId);
		},
		getUserProfile: getUserProfile(ports),
		registerUser: async (input: { accountId: AccountId; values: UserValues }): Promise<User> => {
			return ports.users.create(input.accountId, parseUserValues(ports.storage, input.values));
		},
		updateLoginUser: async (input: Acting<{ values: UserValues }>): Promise<User> => {
			return ports.users.update(input.loginUserId, parseUserValues(ports.storage, input.values));
		},
		issueProfileImageUpload: issueProfileImageUpload(ports),
	};
};

export type UseCases = ReturnType<typeof createUseCases>;
