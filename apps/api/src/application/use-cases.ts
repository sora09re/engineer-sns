import type { AccountId } from "../domain/account";
import { isSelfFollow } from "../domain/follow";
import { canDeletePost, type PostId } from "../domain/post";
import { parseProfileImage, profileImageExtension } from "../domain/profile-image";
import type { User, UserId, UserValues } from "../domain/user";
import { createPost } from "./create-post";
import { ApplicationError, postNotFoundMessage, userNotFoundMessage } from "./errors";
import { parseUserValues } from "./parse-user-values";
import type {
	FollowCursor,
	FollowRepository,
	LikeRepository,
	Page,
	PostCursor,
	PostRepository,
	ProfileImageStorage,
	UserRepository,
	UsernameCursor,
} from "./ports";
import { emptyPage, type PostView, viewPost, viewPostsAfter } from "./post-view";
import { type UserProfile, type UserView, viewUser, viewUsersAfter } from "./user-view";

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
			return viewPostsAfter(input, (paging) => {
				return ports.posts.findTimelineFor(viewerId, paging);
			});
		},
		getPost: async (input: Viewing<{ postId: PostId }>): Promise<PostView> => {
			const post = await ports.posts.findSummaryById(input.postId, input.viewerId);
			if (!post) {
				throw new ApplicationError("notFound", postNotFoundMessage);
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
		searchPosts: async (input: Paged<{ keyword: string | null }>): Promise<Page<PostView>> => {
			const { keyword } = input;
			if (keyword === null) {
				return emptyPage;
			}
			return viewPostsAfter(input, (paging) => {
				return ports.posts.searchTopLevel(keyword, input.viewerId, paging);
			});
		},
		createPost: createPost(ports),
		deletePost: async (input: Acting<{ postId: PostId }>): Promise<void> => {
			const post = await ports.posts.findById(input.postId);
			if (!post) {
				throw new ApplicationError("notFound", postNotFoundMessage);
			}
			if (!canDeletePost(post, input.loginUserId)) {
				throw new ApplicationError("forbidden", "この投稿は削除できません。");
			}
			await ports.posts.delete(post.id);
		},
		likePost: (input: Acting<{ postId: PostId }>): Promise<void> => {
			return ports.likes.add({ postId: input.postId, userId: input.loginUserId });
		},
		unlikePost: (input: Acting<{ postId: PostId }>): Promise<void> => {
			return ports.likes.remove({ postId: input.postId, userId: input.loginUserId });
		},
		followUser: async (input: Acting<{ userId: UserId }>): Promise<void> => {
			const follow = { followerId: input.loginUserId, followeeId: input.userId };
			if (isSelfFollow(follow)) {
				throw new ApplicationError("validation", "自分はフォローできません。");
			}
			await ports.follows.add(follow);
		},
		unfollowUser: (input: Acting<{ userId: UserId }>): Promise<void> => {
			return ports.follows.remove({ followerId: input.loginUserId, followeeId: input.userId });
		},
		getFollowers: (
			input: Viewing<{ userId: UserId; cursor: FollowCursor | null }>,
		): Promise<Page<UserView, FollowCursor>> => {
			return viewUsersAfter(ports, input, (paging) => {
				return ports.users.findFollowersOf(input.userId, paging);
			});
		},
		getFollowees: (
			input: Viewing<{ userId: UserId; cursor: FollowCursor | null }>,
		): Promise<Page<UserView, FollowCursor>> => {
			return viewUsersAfter(ports, input, (paging) => {
				return ports.users.findFolloweesOf(input.userId, paging);
			});
		},
		searchUsers: async (
			input: Viewing<{ keyword: string | null; cursor: UsernameCursor | null }>,
		): Promise<Page<UserView, UsernameCursor>> => {
			const { keyword } = input;
			if (keyword === null) {
				return emptyPage;
			}
			return viewUsersAfter(ports, input, (paging) => {
				return ports.users.search(keyword, paging);
			});
		},
		getLoginUser: (accountId: AccountId): Promise<User | null> => {
			return ports.users.findByAccountId(accountId);
		},
		getUserProfile: async (input: Viewing<{ userId: UserId }>): Promise<UserProfile> => {
			const profile = await ports.users.findProfile(input.userId);
			if (!profile) {
				throw new ApplicationError("notFound", userNotFoundMessage);
			}
			const view = await viewUser(ports, { viewerId: input.viewerId, user: profile.user });
			return {
				...view,
				followerCount: profile.followerCount,
				followeeCount: profile.followeeCount,
			};
		},
		registerUser: async (input: { accountId: AccountId; values: UserValues }): Promise<User> => {
			return ports.users.create(input.accountId, parseUserValues(ports.storage, input.values));
		},
		updateLoginUser: async (input: Acting<{ values: UserValues }>): Promise<User> => {
			return ports.users.update(input.loginUserId, parseUserValues(ports.storage, input.values));
		},
		issueProfileImageUpload: async (input: {
			accountId: AccountId;
			contentType: string;
			size: number;
		}): Promise<{ uploadUrl: string; publicUrl: string }> => {
			const image = parseProfileImage(input);
			if (!image.ok) {
				throw new ApplicationError("validation", image.error);
			}
			return ports.storage.createUploadTarget(
				`${input.accountId}/${crypto.randomUUID()}.${profileImageExtension(image.contentType)}`,
			);
		},
	};
};

export type UseCases = ReturnType<typeof createUseCases>;
