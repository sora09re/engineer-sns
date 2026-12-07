import { hashKey, type InfiniteData, type QueryClient } from "@tanstack/react-query";

import type { PostView } from "./http";

const posts = ["posts"] as const;
const users = ["users"] as const;
const follows = ["follows"] as const;

const postKeys = {
	all: posts,
	timeline: () => [...posts, "timeline"] as const,
	detail: (postId: string) => [...posts, "detail", postId] as const,
	comments: (postId: string) => [...posts, "comments", postId] as const,
	user: (userId: string) => [...posts, "user", userId] as const,
	search: (keyword: string) => [...posts, "search", keyword] as const,
};

const userKeys = {
	all: users,
	current: () => [...users, "current"] as const,
	profile: (userId: string) => [...users, "profile", userId] as const,
	search: (keyword: string) => [...users, "search", keyword] as const,
};

const followKeys = {
	all: follows,
	followers: (userId: string) => [...follows, "followers", userId] as const,
	followees: (userId: string) => [...follows, "followees", userId] as const,
};

export const queryKeys = { posts: postKeys, users: userKeys, follows: followKeys };

export const afterPostsChanged = (queryClient: QueryClient) => {
	return queryClient.invalidateQueries({ queryKey: postKeys.all });
};

const isNewer = (a: PostView, b: PostView) => {
	return a.createdAt > b.createdAt || (a.createdAt === b.createdAt && a.id > b.id);
};

const insertNewestFirst = (items: PostView[], created: PostView) => {
	const index = items.findIndex((item) => !isNewer(item, created));
	const at = index === -1 ? items.length : index;
	return [...items.slice(0, at), created, ...items.slice(at)];
};

export const afterPostCreated = (queryClient: QueryClient, created: PostView) => {
	if (created.parentPostId !== null) {
		return afterPostsChanged(queryClient);
	}
	const timeline = postKeys.timeline();
	if (queryClient.isFetching({ queryKey: timeline }) > 0) {
		void queryClient.refetchQueries({ queryKey: timeline });
	}
	queryClient.setQueryData<PostPages>(timeline, (old) => {
		if (
			!isPostPages(old) ||
			old.pages.some((page) => page.items.some((item) => item.id === created.id))
		) {
			return undefined;
		}
		return {
			...old,
			pages: old.pages.map((page, index) => {
				return index === 0 ? { ...page, items: insertNewestFirst(page.items, created) } : page;
			}),
		};
	});
	void queryClient.invalidateQueries({
		queryKey: postKeys.all,
		predicate: (query) => query.queryHash !== hashKey(timeline),
	});
};

type PostPages = InfiniteData<{ items: PostView[]; nextCursor: string | null }>;

const isPostPages = (data: unknown): data is PostPages => {
	return typeof data === "object" && data !== null && "pages" in data;
};

const isPost = (data: unknown): data is PostView => {
	return typeof data === "object" && data !== null && "id" in data;
};

export const afterPostLiked = (queryClient: QueryClient, postId: string, like: boolean) => {
	const patch = (post: PostView): PostView => {
		if (post.id !== postId || post.isLiked === like) {
			return post;
		}
		return { ...post, isLiked: like, likeCount: post.likeCount + (like ? 1 : -1) };
	};
	queryClient.setQueriesData({ queryKey: postKeys.all }, (data: unknown) => {
		if (isPostPages(data)) {
			return {
				...data,
				pages: data.pages.map((page) => ({ ...page, items: page.items.map(patch) })),
			};
		}
		return isPost(data) ? patch(data) : data;
	});
};

export const afterPostDeleted = async (queryClient: QueryClient, postId: string) => {
	const deleted = [postKeys.detail(postId), postKeys.comments(postId)].map(hashKey);
	await queryClient.invalidateQueries({ queryKey: postKeys.all, refetchType: "none" });
	await queryClient.refetchQueries({
		queryKey: postKeys.all,
		type: "active",
		predicate: (query) => !deleted.includes(query.queryHash),
	});
};

export const afterUsersChanged = (queryClient: QueryClient) => {
	return Promise.all([
		queryClient.invalidateQueries({ queryKey: followKeys.all }),
		queryClient.invalidateQueries({ queryKey: userKeys.all }),
		queryClient.invalidateQueries({ queryKey: postKeys.all }),
	]);
};

export const afterUserRegistered = (queryClient: QueryClient) => {
	return queryClient.invalidateQueries({ queryKey: userKeys.all, refetchType: "all" });
};
